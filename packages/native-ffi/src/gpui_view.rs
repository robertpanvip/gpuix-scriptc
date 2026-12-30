//! Standalone GPUI application bridge for the C ABI static library.
//!
//! Uses the open-source `gpui` / `gpui_platform` crates from crates.io (no
//! `zed/` submodule, no napi-rs). The GUII event loop runs on its own thread;
//! the scriptc thread submits commands through a lock-protected queue which a
//! foreground GPUI task drains every 8 ms.

use std::collections::VecDeque;
use std::ffi::c_void;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use gpui::{
    App, Bounds, Context, Div, MouseButton, MouseDownEvent, Render, SharedString, Window,
    WindowBounds, WindowOptions, div, prelude::*, px, rgb, size,
};
use serde_json::Value;

use crate::retained::{NodeSnapshot, RetainedTree, TreeSnapshot};

pub type EventCallback = extern "C" fn(*const u8, usize, *mut c_void);
pub type FrameWakeCallback = extern "C" fn(*mut c_void);

/// Raw pointers are stored as usize so `Shared` remains Send + Sync.
#[derive(Default, Clone, Copy)]
pub struct Callbacks {
    pub event: Option<(usize, usize)>,
    pub wake: Option<(usize, usize)>,
}

impl Callbacks {
    pub fn emit_event(&self, json: &[u8]) {
        if let Some((fp, ctx)) = self.event {
            let cb: EventCallback = unsafe { std::mem::transmute::<usize, EventCallback>(fp) };
            cb(json.as_ptr(), json.len(), ctx as *mut c_void);
        }
    }
    pub fn emit_wake(&self) {
        if let Some((fp, ctx)) = self.wake {
            let cb: FrameWakeCallback = unsafe { std::mem::transmute::<usize, FrameWakeCallback>(fp) };
            cb(ctx as *mut c_void);
        }
    }
}

#[derive(Default)]
pub struct RuntimeState {
    pub width: f64,
    pub height: f64,
    pub title: String,
    pub fullscreen: bool,
    pub focused_id: u64,
    pub clipboard: Vec<u8>,
    pub selected: Vec<u8>,
    pub event_queue: VecDeque<Vec<u8>>,
    pub window_ready: bool,
    pub callbacks: Callbacks,
}

pub enum Command {
    Redraw,
    SetTitle(String),
    Resize(f64, f64),
    Activate,
    Minimize,
    Zoom,
    ToggleFullscreen,
    FocusNext,
    FocusPrev,
    Blur,
    WriteClipboard(String),
    ReadClipboard,
    Notify(String),
    DismissNotification(String),
    Quit,
}

pub struct Shared {
    pub tree: Mutex<RetainedTree>,
    pub commands: Mutex<VecDeque<Command>>,
    pub state: Mutex<RuntimeState>,
}

impl Shared {
    pub fn new() -> Arc<Self> {
        Arc::new(Self {
            tree: Mutex::new(RetainedTree::new()),
            commands: Mutex::new(VecDeque::new()),
            state: Mutex::new(RuntimeState {
                width: 800.0,
                height: 600.0,
                title: "GPUIX".to_string(),
                ..Default::default()
            }),
        })
    }

    pub fn push(&self, cmd: Command) {
        if let Ok(mut q) = self.commands.lock() {
            q.push_back(cmd);
        }
    }

    pub fn emit_event(&self, json: Vec<u8>) {
        let cb = match self.state.lock() {
            Ok(s) => s.callbacks,
            Err(_) => return,
        };
        cb.emit_event(&json);
    }
}

pub struct WindowInit {
    pub title: String,
    pub width: f64,
    pub height: f64,
    pub fullscreen: bool,
}

/// Launch the standalone GPUI application thread and wait for the first window.
pub fn spawn_gpui(shared: Arc<Shared>, init: WindowInit) -> Result<(), String> {
    {
        let mut state = shared
            .state
            .lock()
            .map_err(|_| "GPUI state lock poisoned".to_string())?;
        state.title = init.title.clone();
        state.width = init.width;
        state.height = init.height;
        state.fullscreen = init.fullscreen;
    }

    let shared_for_thread = shared.clone();
    std::thread::Builder::new()
        .name("gpuix-gpui".to_string())
        .spawn(move || {
            gpui_platform::application().run(move |cx: &mut App| {
                let bounds = Bounds::centered(
                    None,
                    size(px(init.width as f32), px(init.height as f32)),
                    cx,
                );
                let opts = WindowOptions {
                    window_bounds: Some(WindowBounds::Windowed(bounds)),
                    ..Default::default()
                };
                let shared_for_view = shared_for_thread.clone();
                cx.open_window(opts, move |window, cx| {
                    window.set_window_title(&init.title);
                    if init.fullscreen {
                        window.toggle_fullscreen();
                    }
                    cx.new(|_| GpuiRootView {
                        shared: shared_for_view.clone(),
                    })
                })
                .detach_and_log_err(cx);
                cx.activate(true);

                let async_cx = cx.to_async();
                let shared_for_loop = shared_for_thread.clone();
                cx.foreground_executor()
                    .spawn(async move {
                        loop {
                            drain_commands(&shared_for_loop, &async_cx);
                            let bg = async_cx.background_executor();
                            bg.timer(Duration::from_millis(8)).await;
                        }
                    })
                    .detach();
            });
        })
        .map_err(|e| format!("failed to spawn GPUI thread: {e}"))?;

    let deadline = Instant::now() + Duration::from_secs(5);
    while Instant::now() < deadline {
        if shared
            .state
            .lock()
            .map(|s| s.window_ready)
            .unwrap_or(false)
        {
            return Ok(());
        }
        std::thread::sleep(Duration::from_millis(5));
    }
    // Headless platforms may not open a window; retained tree and FFI calls
    // still work, so do not fail init on timeout.
    Ok(())
}

fn drain_commands(shared: &Arc<Shared>, cx: &gpui::AsyncApp) {
    let cmds: Vec<Command> = match shared.commands.lock() {
        Ok(mut q) => q.drain(..).collect(),
        Err(_) => return,
    };
    for cmd in cmds {
        match cmd {
            Command::Redraw => cx.update(|cx| {
                if let Some(handle) = cx.windows().first().copied() {
                    let _ = handle.update(cx, |_, window, _| window.refresh());
                }
            }),
            Command::SetTitle(title) => {
                cx.update(|cx| {
                    if let Some(handle) = cx.windows().first().copied() {
                        let _ = handle.update(cx, |_, window, _| window.set_window_title(&title));
                    }
                });
                if let Ok(mut s) = shared.state.lock() {
                    s.title = title;
                }
            }
            Command::Resize(w, h) => {
                cx.update(|cx| {
                    if let Some(handle) = cx.windows().first().copied() {
                        let _ = handle.update(cx, |_, window, _| {
                            window.resize(size(px(w as f32), px(h as f32)));
                        });
                    }
                });
                if let Ok(mut s) = shared.state.lock() {
                    s.width = w;
                    s.height = h;
                }
            }
            Command::Activate => cx.update(|cx| cx.activate(true)),
            Command::Minimize => cx.update(|cx| {
                if let Some(handle) = cx.windows().first().copied() {
                    let _ = handle.update(cx, |_, window, _| window.minimize_window());
                }
            }),
            Command::Zoom => cx.update(|cx| {
                if let Some(handle) = cx.windows().first().copied() {
                    let _ = handle.update(cx, |_, window, _| window.zoom_window());
                }
            }),
            Command::ToggleFullscreen => {
                let next = cx.update(|cx| {
                    cx.windows()
                        .first()
                        .copied()
                        .map(|handle| {
                            let mut v = false;
                            let _ = handle.update(cx, |_, window, _| {
                                window.toggle_fullscreen();
                                v = window.is_fullscreen();
                            });
                            v
                        })
                        .unwrap_or(false)
                });
                if let Ok(mut s) = shared.state.lock() {
                    s.fullscreen = next;
                }
            }
            Command::FocusNext => cx.update(|cx| {
                if let Some(handle) = cx.windows().first().copied() {
                    let _ = handle.update(cx, |_, window, cx| window.focus_next(cx));
                }
            }),
            Command::FocusPrev => cx.update(|cx| {
                if let Some(handle) = cx.windows().first().copied() {
                    let _ = handle.update(cx, |_, window, cx| window.focus_prev(cx));
                }
            }),
            Command::Blur => {
                cx.update(|cx| {
                    if let Some(handle) = cx.windows().first().copied() {
                        let _ = handle.update(cx, |_, window, cx| window.blur(cx));
                    }
                });
                if let Ok(mut s) = shared.state.lock() {
                    s.focused_id = 0;
                }
            }
            Command::WriteClipboard(text) => {
                cx.update(|cx| cx.write_to_clipboard(gpui::ClipboardItem::new_string(text)));
            }
            Command::ReadClipboard => {
                let text = cx.update(|cx| {
                    cx.read_from_clipboard().and_then(|item| {
                        item.entries.iter().find_map(|entry| match entry {
                            gpui::ClipboardEntry::String(s) => Some(s.text.clone()),
                            _ => None,
                        })
                    })
                });
                if let Ok(mut s) = shared.state.lock() {
                    s.clipboard = text.unwrap_or_default().into_bytes();
                }
            }
            Command::Notify(json) => {
                if let Ok(v) = serde_json::from_str::<Value>(&json) {
                    let tag = v
                        .get("tag")
                        .and_then(Value::as_str)
                        .unwrap_or("gpuix")
                        .to_string();
                    let title = v
                        .get("title")
                        .and_then(Value::as_str)
                        .unwrap_or("GPUIX")
                        .to_string();
                    let body = v
                        .get("body")
                        .and_then(Value::as_str)
                        .unwrap_or("")
                        .to_string();
                    cx.update(|cx| {
                        cx.show_system_notification(gpui::SystemNotification {
                            tag: tag.into(),
                            title: title.into(),
                            body: body.into(),
                            actions: Vec::new(),
                        })
                    });
                }
            }
            Command::DismissNotification(tag) => {
                cx.update(|cx| {
                    let _ = cx.dismiss_system_notification(&tag);
                });
            }
            Command::Quit => cx.update(|cx| cx.quit()),
        }
    }
}

pub struct GpuiRootView {
    shared: Arc<Shared>,
}

impl Render for GpuiRootView {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        if let Ok(mut state) = self.shared.state.lock() {
            if !state.window_ready {
                state.window_ready = true;
                let b = window.bounds();
                let w: f32 = b.size.width / px(1.0);
                let h: f32 = b.size.height / px(1.0);
                state.width = w as f64;
                state.height = h as f64;
            }
        }
        let callbacks = self
            .shared
            .state
            .lock()
            .map(|s| s.callbacks)
            .unwrap_or_default();
        callbacks.emit_wake();

        let snapshot = self
            .shared
            .tree
            .lock()
            .map(|t| t.snapshot())
            .unwrap_or_else(|_| TreeSnapshot {
                root: None,
                nodes: Vec::new(),
                revision: 0,
            });
        let mut element = div().size_full();
        if let Some(root) = snapshot.root {
            element = element.child(build_node(root, &snapshot, &self.shared, 0));
        }
        element
    }
}

fn build_node(id: u64, tree: &TreeSnapshot, shared: &Arc<Shared>, depth: usize) -> Div {
    let mut el = div();
    let Some(node) = tree.get(id) else {
        return el;
    };
    el = apply_style(el, node);
    if let Some(content) = &node.content {
        el = el.child(SharedString::from(content.clone()));
    }
    if node.events.iter().any(|e| e == "mouseDown" || e == "click") {
        let shared = shared.clone();
        let event_type = if node.events.iter().any(|e| e == "click") {
            "click"
        } else {
            "mouseDown"
        }
        .to_string();
        el = el.on_mouse_down(MouseButton::Left, move |event: &MouseDownEvent, _window, _cx| {
            let payload = serde_json::json!({
                "elementId": id,
                "eventType": event_type,
                "x": event.position.x / px(1.0),
                "y": event.position.y / px(1.0),
                "button": 0,
                "clickCount": event.click_count,
            });
            shared.emit_event(payload.to_string().into_bytes());
        });
    }
    if depth < 256 {
        for &child in &node.children {
            el = el.child(build_node(child, tree, shared, depth + 1));
        }
    }
    el
}

fn num(style: &Value, key: &str) -> Option<f32> {
    style.get(key).and_then(Value::as_f64).map(|v| v as f32)
}

fn color(style: &Value, key: &str) -> Option<gpui::Hsla> {
    let s = style.get(key)?.as_str()?;
    let hex = s.trim_start_matches('#');
    let hex = if hex.len() == 3 {
        format!(
            "{}{}{}{}{}{}",
            &hex[0..1], &hex[0..1], &hex[1..2], &hex[1..2], &hex[2..3], &hex[2..3]
        )
    } else if hex.len() == 6 {
        hex.to_string()
    } else {
        return None;
    };
    u32::from_str_radix(&hex, 16)
        .ok()
        .map(|v| gpui::Hsla::from(rgb(v)))
}

fn apply_style(mut el: Div, node: &NodeSnapshot) -> Div {
    let Some(style) = &node.style else {
        return el;
    };
    if let Some(w) = num(style, "width") {
        el = el.w(px(w));
    }
    if let Some(h) = num(style, "height") {
        el = el.h(px(h));
    }
    if let Some(c) = color(style, "backgroundColor") {
        el = el.bg(c);
    }
    if let Some(c) = color(style, "color") {
        el = el.text_color(c);
    }
    if let Some(p) = num(style, "padding") {
        el = el.p(px(p));
    }
    if let Some(p) = num(style, "paddingTop") {
        el = el.pt(px(p));
    }
    if let Some(p) = num(style, "paddingRight") {
        el = el.pr(px(p));
    }
    if let Some(p) = num(style, "paddingBottom") {
        el = el.pb(px(p));
    }
    if let Some(p) = num(style, "paddingLeft") {
        el = el.pl(px(p));
    }
    if let Some(g) = num(style, "gap") {
        el = el.gap(px(g));
    }
    if style.get("display").and_then(Value::as_str) == Some("flex") || style.get("flexDirection").is_some() {
        el = el.flex();
    }
    match style.get("flexDirection").and_then(Value::as_str) {
        Some("column") => el = el.flex_col(),
        Some("row") => el = el.flex_row(),
        _ => {}
    }
    match style.get("alignItems").and_then(Value::as_str) {
        Some("center") => el = el.items_center(),
        _ => {}
    }
    match style.get("justifyContent").and_then(Value::as_str) {
        Some("center") => el = el.justify_center(),
        _ => {}
    }
    if let Some(fs) = num(style, "fontSize") {
        el = el.text_size(px(fs));
    }
    if let Some(r) = num(style, "borderRadius") {
        el = el.rounded(px(r));
    }
    if let Some(b) = num(style, "borderWidth") {
        if b > 0.0 {
            el = el.border_1();
        }
    }
    if let Some(c) = color(style, "borderColor") {
        el = el.border_color(c);
    }
    if style.get("position").and_then(Value::as_str) == Some("absolute") {
        el = el.absolute();
        if let Some(l) = num(style, "left") {
            el = el.left(px(l));
        }
        if let Some(t) = num(style, "top") {
            el = el.top(px(t));
        }
    }
    el
}
