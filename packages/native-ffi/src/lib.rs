//! C ABI static library exposing standalone GPUI to scriptc native FFI.
//!
//! Replaces the napi-rs `.node` addon with direct C symbols linked into the
//! scriptc executable. The ABI is defined in `../gpuix_ffi.h` and bound in
//! `../ffi.<target>.json` + `../index.d.ts`. GPUI itself comes from the
//! open-source `gpui` / `gpui_platform` crates on crates.io.
//!
//! Build:
//!   cargo build --release -p pan-native-ffi
//!   cp ../../target/release/libpan_native_ffi.a ./libgpuix_ffi.a

mod anchored;
mod gpui_view;
mod input;
mod motion;
mod retained;
mod style;

use std::ffi::c_void;
use std::io::IsTerminal;
use std::panic::catch_unwind;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use gpui_view::{Command, FrameWakeCallback, Shared, WindowInit};
use serde_json::Value;

pub const GPUIX_FFI_OK: i32 = 0;
pub const GPUIX_FFI_INVALID_HANDLE: i32 = 1;
pub const GPUIX_FFI_NOT_INITIALIZED: i32 = 2;
pub const GPUIX_FFI_INVALID_INPUT: i32 = 3;
pub const GPUIX_FFI_BUFFER_TOO_SMALL: i32 = 4;
pub const GPUIX_FFI_NATIVE_ERROR: i32 = 5;
pub const GPUIX_FFI_UNSUPPORTED: i32 = -1;

const HANDLE: u64 = 1;

type EventCallback = extern "C" fn(*const u8, usize, *mut c_void);

static CORE: Mutex<Option<Arc<Shared>>> = Mutex::new(None);

fn with_core<R: Clone>(f: impl FnOnce(&Arc<Shared>) -> R, default: R) -> R {
    match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        let guard = CORE.lock().unwrap_or_else(|e| e.into_inner());
        match guard.as_ref() {
            Some(core) => f(core),
            None => default.clone(),
        }
    })) {
        Ok(v) => v,
        Err(_) => default,
    }
}

fn check_handle(handle: u64) -> bool {
    handle == HANDLE
        && CORE
            .lock()
            .map(|g| g.is_some())
            .unwrap_or(false)
}

fn cstr(bytes: *const u8, len: usize) -> String {
    if bytes.is_null() || len == 0 {
        return String::new();
    }
    let slice = unsafe { std::slice::from_raw_parts(bytes, len) };
    String::from_utf8_lossy(slice).into_owned()
}

fn put_u32_le(out: &mut [u8], offset: usize, v: u32) {
    let b = v.to_le_bytes();
    out[offset..offset + 4].copy_from_slice(&b);
}

fn put_u64_le(out: &mut [u8], offset: usize, v: u64) {
    let b = v.to_le_bytes();
    out[offset..offset + 8].copy_from_slice(&b);
}

fn put_f64_le(out: &mut [u8], offset: usize, v: f64) {
    let b = v.to_le_bytes();
    out[offset..offset + 8].copy_from_slice(&b);
}

fn write_bytes(out: *mut u8, out_len: usize, data: &[u8]) -> i32 {
    if data.len() > out_len {
        return GPUIX_FFI_BUFFER_TOO_SMALL;
    }
    if !data.is_empty() {
        if out.is_null() {
            return GPUIX_FFI_INVALID_INPUT;
        }
        unsafe {
            std::ptr::copy_nonoverlapping(data.as_ptr(), out, data.len());
        }
    }
    data.len() as i32
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_is_terminal() -> bool {
    std::io::stdout().is_terminal()
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_create() -> u64 {
    match catch_unwind(|| {
        let mut guard = CORE.lock().unwrap_or_else(|e| e.into_inner());
        if guard.is_some() {
            return 0;
        }
        *guard = Some(Shared::new());
        HANDLE
    }) {
        Ok(h) => h,
        Err(_) => 0,
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_destroy(handle: u64) {
    if handle != HANDLE {
        return;
    }
    let _ = catch_unwind(|| {
        let core = {
            let mut guard = CORE.lock().unwrap_or_else(|e| e.into_inner());
            guard.take()
        };
        if let Some(core) = core {
            core.push(Command::Quit);
            if let Ok(mut state) = core.state.lock() {
                state.callbacks.event = None;
                state.callbacks.wake = None;
            }
        }
    });
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_init(
    handle: u64,
    options_json: *const u8,
    options_len: usize,
) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    let json = cstr(options_json, options_len);
    let opts: Value = serde_json::from_str(&json).unwrap_or(Value::Null);
    let title = opts
        .get("title")
        .and_then(Value::as_str)
        .unwrap_or("PAN")
        .to_string();
    let width = opts
        .get("width")
        .and_then(Value::as_f64)
        .unwrap_or(800.0)
        .max(1.0);
    let height = opts
        .get("height")
        .and_then(Value::as_f64)
        .unwrap_or(600.0)
        .max(1.0);
    let fullscreen = opts
        .get("fullscreen")
        .and_then(Value::as_bool)
        .unwrap_or(false);
    let init = WindowInit {
        title,
        width,
        height,
        fullscreen,
    };
    let core = with_core(|c| Some(c.clone()), None);
    let Some(core) = core else {
        return GPUIX_FFI_INVALID_HANDLE;
    };
    match gpui_view::spawn_gpui(core, init) {
        Ok(()) => GPUIX_FFI_OK,
        Err(_) => GPUIX_FFI_NATIVE_ERROR,
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_tick(handle: u64) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    let initialized = with_core(
        |c| c.state.lock().map(|s| s.window_ready).unwrap_or(false),
        false,
    );
    if !initialized {
        return GPUIX_FFI_NOT_INITIALIZED;
    }
    1
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_requires_tick(handle: u64) -> bool {
    check_handle(handle)
        && with_core(|c| c.state.lock().map(|s| s.window_ready).unwrap_or(false), false)
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_apply_batch(
    handle: u64,
    batch_json: *const u8,
    batch_len: usize,
    out_ids: *mut u8,
    out_len: usize,
) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    if batch_json.is_null() || batch_len == 0 {
        return GPUIX_FFI_INVALID_INPUT;
    }
    let bytes = unsafe { std::slice::from_raw_parts(batch_json, batch_len) };
    let core = with_core(|c| Some(c.clone()), None);
    let Some(core) = core else {
        return GPUIX_FFI_INVALID_HANDLE;
    };
    let destroyed = match core
        .tree
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .apply_batch(bytes)
    {
        Ok(ids) => ids,
        Err(_) => return GPUIX_FFI_INVALID_INPUT,
    };
    core.push(Command::Redraw);
    let max = (out_len / 4).min(destroyed.len()).min(i32::MAX as usize);
    if max > 0 && out_ids.is_null() {
        return GPUIX_FFI_INVALID_INPUT;
    }
    for (i, id) in destroyed.iter().take(max).enumerate() {
        put_u32_le(
            unsafe { std::slice::from_raw_parts_mut(out_ids, out_len) },
            i * 4,
            *id,
        );
    }
    max as i32
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_set_event_callback(cb: Option<EventCallback>, ctx: *mut c_void) {
    with_core(
        |c| {
            if let Ok(mut s) = c.state.lock() {
                s.callbacks.event = cb.map(|f| (f as usize, ctx as usize));
            }
        },
        (),
    );
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_clear_event_callback(_cb: Option<EventCallback>, _ctx: *mut c_void) {
    with_core(
        |c| {
            if let Ok(mut s) = c.state.lock() {
                s.callbacks.event = None;
            }
        },
        (),
    );
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_set_frame_wake_callback(
    cb: Option<FrameWakeCallback>,
    ctx: *mut c_void,
) -> bool {
    with_core(
        |c| {
            if let Ok(mut s) = c.state.lock() {
                s.callbacks.wake = cb.map(|f| (f as usize, ctx as usize));
                s.callbacks.wake.is_some()
            } else {
                false
            }
        },
        false,
    )
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_clear_frame_wake_callback(
    _cb: Option<FrameWakeCallback>,
    _ctx: *mut c_void,
) {
    with_core(
        |c| {
            if let Ok(mut s) = c.state.lock() {
                s.callbacks.wake = None;
            }
        },
        (),
    );
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_get_window_size(handle: u64, out: *mut u8, out_len: usize) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    if out_len < 16 {
        return GPUIX_FFI_BUFFER_TOO_SMALL;
    }
    let (w, h) = with_core(
        |c| {
            c.state
                .lock()
                .map(|s| (s.width, s.height))
                .unwrap_or((0.0, 0.0))
        },
        (0.0, 0.0),
    );
    let buf = unsafe { std::slice::from_raw_parts_mut(out, out_len) };
    put_f64_le(buf, 0, w);
    put_f64_le(buf, 8, h);
    16
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_get_window_insets(handle: u64, out: *mut u8, out_len: usize) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    if out_len < 64 {
        return GPUIX_FFI_BUFFER_TOO_SMALL;
    }
    let buf = unsafe { std::slice::from_raw_parts_mut(out, out_len) };
    for i in 0..8 {
        put_f64_le(buf, i * 8, 0.0);
    }
    64
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_set_window_title(
    handle: u64,
    title: *const u8,
    title_len: usize,
) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    let title = cstr(title, title_len);
    let core = with_core(|c| Some(c.clone()), None);
    let Some(core) = core else {
        return GPUIX_FFI_INVALID_HANDLE;
    };
    core.push(Command::SetTitle(title));
    GPUIX_FFI_OK
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_resize_window(handle: u64, width: f64, height: f64) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    with_core(
        |c| {
            if let Ok(mut s) = c.state.lock() {
                s.width = width;
                s.height = height;
            }
            c.push(Command::Resize(width, height));
        },
        (),
    );
    GPUIX_FFI_OK
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_activate_window(handle: u64) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    with_core(|c| c.push(Command::Activate), ());
    GPUIX_FFI_OK
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_minimize_window(handle: u64) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    with_core(|c| c.push(Command::Minimize), ());
    GPUIX_FFI_OK
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_zoom_window(handle: u64) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    with_core(|c| c.push(Command::Zoom), ());
    GPUIX_FFI_OK
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_toggle_fullscreen(handle: u64) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    with_core(
        |c| {
            if let Ok(mut s) = c.state.lock() {
                s.fullscreen = !s.fullscreen;
            }
            c.push(Command::ToggleFullscreen);
        },
        (),
    );
    GPUIX_FFI_OK
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_is_fullscreen(handle: u64) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    let v = with_core(
        |c| c.state.lock().map(|s| s.fullscreen).unwrap_or(false),
        false,
    );
    if v { 1 } else { 0 }
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_focus_element(handle: u64, element_id: u64) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    with_core(
        |c| {
            if let Ok(mut s) = c.state.lock() {
                s.focused_id = element_id;
            }
        },
        (),
    );
    GPUIX_FFI_OK
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_get_focused_element_id(
    handle: u64,
    out: *mut u8,
    out_len: usize,
) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    let id = with_core(
        |c| c.state.lock().map(|s| s.focused_id).unwrap_or(0),
        0,
    );
    if id == 0 {
        return 0;
    }
    if out_len < 8 {
        return GPUIX_FFI_BUFFER_TOO_SMALL;
    }
    put_u64_le(unsafe { std::slice::from_raw_parts_mut(out, out_len) }, 0, id);
    8
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_focus_next(handle: u64) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    with_core(|c| c.push(Command::FocusNext), ());
    GPUIX_FFI_OK
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_focus_previous(handle: u64) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    with_core(|c| c.push(Command::FocusPrev), ());
    GPUIX_FFI_OK
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_blur(handle: u64) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    with_core(|c| c.push(Command::Blur), ());
    GPUIX_FFI_OK
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_set_window_key_events(
    handle: u64,
    _key_down: bool,
    _key_up: bool,
    _event_id: u64,
) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    GPUIX_FFI_OK
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_set_window_selection_change(
    handle: u64,
    _enabled: bool,
    _event_id: u64,
) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    GPUIX_FFI_OK
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_write_clipboard(
    handle: u64,
    text: *const u8,
    text_len: usize,
) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    let text = cstr(text, text_len);
    with_core(|c| c.push(Command::WriteClipboard(text)), ());
    GPUIX_FFI_OK
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_read_clipboard(handle: u64, out: *mut u8, out_len: usize) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    let core = with_core(|c| Some(c.clone()), None);
    let Some(core) = core else {
        return GPUIX_FFI_INVALID_HANDLE;
    };
    if let Ok(mut s) = core.state.lock() {
        s.clipboard.clear();
    }
    core.push(Command::ReadClipboard);
    let deadline = Instant::now() + Duration::from_millis(200);
    loop {
        if let Ok(s) = core.state.lock() {
            if !s.clipboard.is_empty() {
                return write_bytes(out, out_len, &s.clipboard);
            }
        }
        if Instant::now() >= deadline {
            return 0;
        }
        std::thread::sleep(Duration::from_millis(2));
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_get_selected_text(handle: u64, out: *mut u8, out_len: usize) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    let data = with_core(
        |c| c.state.lock().map(|s| s.selected.clone()).unwrap_or_default(),
        Vec::new(),
    );
    write_bytes(out, out_len, &data)
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_clear_selection(handle: u64) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    with_core(
        |c| {
            if let Ok(mut s) = c.state.lock() {
                s.selected.clear();
            }
        },
        (),
    );
    GPUIX_FFI_OK
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_notify(
    handle: u64,
    options_json: *const u8,
    options_len: usize,
) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    let json = cstr(options_json, options_len);
    with_core(|c| c.push(Command::Notify(json)), ());
    GPUIX_FFI_OK
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_dismiss_notification(
    handle: u64,
    tag: *const u8,
    tag_len: usize,
) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    let tag = cstr(tag, tag_len);
    with_core(|c| c.push(Command::DismissNotification(tag)), ());
    GPUIX_FFI_OK
}

#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_poll_event(handle: u64, out: *mut u8, out_len: usize) -> i32 {
    if !check_handle(handle) {
        return GPUIX_FFI_INVALID_HANDLE;
    }
    let item = with_core(
        |c| {
            c.state
                .lock()
                .ok()
                .and_then(|mut s| s.event_queue.pop_front())
        },
        None,
    );
    match item {
        Some(bytes) => write_bytes(out, out_len, &bytes),
        None => 0,
    }
}

/// Test helper (not exported in the production manifest).
#[unsafe(no_mangle)]
pub extern "C" fn gpuix_ffi_emit_event(event_json: *const u8, event_len: usize) {
    let json = cstr(event_json, event_len);
    with_core(|c| c.emit_event(json.into_bytes()), ());
}
