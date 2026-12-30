//! Standalone GPUI application bridge for the C ABI static library.
//!
//! Uses the open-source `gpui` / `gpui_platform` crates from crates.io (no
//! `zed/` submodule, no napi-rs). The GUII event loop runs on its own thread;
//! the scriptc thread submits commands through a lock-protected queue which a
//! foreground GPUI task drains every 8 ms.

use std::cell::RefCell;
use std::collections::{HashMap, VecDeque};
use std::ffi::c_void;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use gpui::{
    AnyElement, App, Bounds, DispatchPhase, Element, ExternalPaths, FocusHandle,
    GlobalElementId, InspectorElementId, LayoutId, MouseButton, MouseDownEvent, MouseMoveEvent,
    MouseUpEvent, Render, ScrollEvent, ScrollHandle, SharedString, Window, WindowBounds,
    WindowOptions, div, prelude::*, px, size,
};
use serde_json::Value;

use crate::anchored;
use crate::motion::{MotionState, MotionStyle};
use crate::retained::{NodeSnapshot, RetainedTree, TreeSnapshot};
use crate::style::{self, StyleDesc};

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
                title: "PAN".to_string(),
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

// Per-frame state that only the GPUI thread touches. `ScrollHandle` and
// `FocusHandle` are `Rc`-backed and not `Send`, so they live in thread-locals
// like Bun's `thread_local SCROLL_HANDLES`; motion states join them so all
// render-side state shares one lifetime.
thread_local! {
    static MOTION_STATES: RefCell<HashMap<u64, MotionState>> = RefCell::new(HashMap::new());
    static SCROLL_HANDLES: RefCell<HashMap<u64, ScrollHandle>> = RefCell::new(HashMap::new());
    static FOCUS_HANDLES: RefCell<HashMap<u64, FocusHandle>> = RefCell::new(HashMap::new());
    static FOCUS_SUBSCRIPTIONS: RefCell<HashMap<(u64, &'static str), gpui::Subscription>> =
        RefCell::new(HashMap::new());
}

fn sync_motion_state(id: u64, source: &Value, now: Instant) {
    MOTION_STATES.with(|states| {
        let mut states = states.borrow_mut();
        match states.entry(id) {
            std::collections::hash_map::Entry::Vacant(entry) => {
                let state = MotionState::new(source, now)
                    .unwrap_or_else(|_| MotionState::invalid(source, now));
                entry.insert(state);
            }
            std::collections::hash_map::Entry::Occupied(mut entry) => {
                let _ = entry.get_mut().sync(source, now);
            }
        }
    });
}

fn motion_visible_style(id: u64, now: Instant) -> Option<MotionStyle> {
    MOTION_STATES.with(|states| {
        states
            .borrow()
            .get(&id)
            .and_then(|state| state.visible_style(now))
    })
}

fn any_motion_active(now: Instant) -> bool {
    MOTION_STATES.with(|states| {
        states
            .borrow()
            .values()
            .any(|state| state.is_active(now))
    })
}

fn retain_frame_state(snapshot: &TreeSnapshot) {
    MOTION_STATES.with(|states| {
        states
            .borrow_mut()
            .retain(|id, _| snapshot.get(*id).is_some());
    });
    SCROLL_HANDLES.with(|handles| {
        handles
            .borrow_mut()
            .retain(|id, _| snapshot.get(*id).is_some());
    });
}

fn scroll_handle_for(id: u64) -> ScrollHandle {
    SCROLL_HANDLES.with(|handles| {
        handles
            .borrow_mut()
            .entry(id)
            .or_insert_with(ScrollHandle::new)
            .clone()
    })
}

fn is_focusable(node: &NodeSnapshot) -> bool {
    node.events
        .iter()
        .any(|event| matches!(event.as_str(), "focus" | "blur" | "keyDown" | "keyUp"))
        || node.custom_props.contains_key("tabIndex")
        || matches!(node.element_type.as_str(), "input" | "textarea")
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
        .name("pan-gpui".to_string())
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
                        .unwrap_or("pan")
                        .to_string();
                    let title = v
                        .get("title")
                        .and_then(Value::as_str)
                        .unwrap_or("PAN")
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
    fn render(&mut self, window: &mut Window, _cx: &mut Context<Self>) -> impl IntoElement {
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
        retain_frame_state(&snapshot);
        sync_focus_handles(&snapshot, &self.shared, window, _cx);
        let mut element = div().size_full();
        if let Some(root) = snapshot.root {
            element = element.child(build_node(root, &snapshot, &self.shared, window, _cx, 0));
        }
        // Keep scheduling frames while any motion track is interpolating; the
        // per-element emitters only report settled completions.
        if any_motion_active(Instant::now()) {
            window.request_animation_frame();
        }
        KeyboardBridge {
            child: element.into_any_element(),
            shared: self.shared.clone(),
        }
    }
}

/// Mirror of Bun's `PanView::sync_focus_handles`: create one persistent
/// `FocusHandle` per focusable element, focus it once on creation when the
/// element requests autofocus, and attach `focus` / `blur` subscriptions the
/// first time the corresponding listener appears.
fn sync_focus_handles(
    snapshot: &TreeSnapshot,
    shared: &Arc<Shared>,
    window: &mut Window,
    cx: &mut Context<GpuiRootView>,
) {
    FOCUS_HANDLES.with(|handles| {
        let mut handles = handles.borrow_mut();
        for node in &snapshot.nodes {
            if !is_focusable(node) || handles.contains_key(&node.id) {
                continue;
            }
            let handle = match node
                .custom_props
                .get("tabIndex")
                .and_then(Value::as_i64)
                .and_then(|index| isize::try_from(index).ok())
            {
                Some(index) => cx
                    .focus_handle()
                    .tab_index(index)
                    .tab_stop(index >= 0),
                None => cx.focus_handle(),
            };
            if node.auto_focus {
                handle.focus(window, cx);
            }
            handles.insert(node.id, handle);
        }
        handles.retain(|id, _| {
            snapshot
                .get(*id)
                .is_some_and(is_focusable)
        });
    });

    FOCUS_SUBSCRIPTIONS.with(|subscriptions| {
        let mut subscriptions = subscriptions.borrow_mut();
        subscriptions.retain(|(id, event), _| {
            snapshot
                .get(*id)
                .is_some_and(|node| node.events.iter().any(|e| e == event))
        });
        for node in &snapshot.nodes {
            for event in ["focus", "blur"] {
                if !node.events.iter().any(|e| e == event) {
                    continue;
                }
                let key = (node.id, event);
                if subscriptions.contains_key(&key) {
                    continue;
                }
                let Some(handle) =
                    FOCUS_HANDLES.with(|handles| handles.borrow().get(&node.id).cloned())
                else {
                    continue;
                };
                let shared = shared.clone();
                let id = node.id;
                let subscription = if event == "focus" {
                    cx.on_focus(&handle, window, move |_this, _window, _cx| {
                        emit(&shared, id, "focus", serde_json::json!({}));
                    })
                } else {
                    cx.on_blur(&handle, window, move |_this, _window, _cx| {
                        emit(&shared, id, "blur", serde_json::json!({}));
                    })
                };
                subscriptions.insert(key, subscription);
            }
        }
    });
}

/// Window-level key bridge matching Bun's `window.on_root_key_event`:
/// `windowKeyDown` / `windowKeyUp` drive Escape dismissal and Tab navigation
/// in `@ts-pan/native/renderer-state`. The FFI backend is a single-window
/// singleton, so `elementId = 1` matches the JS renderer's first `generation`.
struct KeyboardBridge {
    child: AnyElement,
    shared: Arc<Shared>,
}

impl Element for KeyboardBridge {
    type RequestLayoutState = LayoutId;
    type PrepaintState = ();

    fn id(&self) -> Option<gpui::ElementId> {
        None
    }

    fn source_location(&self) -> Option<&'static std::panic::Location<'static>> {
        None
    }

    fn request_layout(
        &mut self,
        id: Option<&GlobalElementId>,
        inspector_id: Option<&InspectorElementId>,
        window: &mut Window,
        cx: &mut App,
    ) -> (LayoutId, Self::RequestLayoutState) {
        let (layout_id, _) =
            Element::request_layout(&mut self.child, id, inspector_id, window, cx);
        (layout_id, layout_id)
    }

    fn prepaint(
        &mut self,
        id: Option<&GlobalElementId>,
        inspector_id: Option<&InspectorElementId>,
        bounds: Bounds<gpui::Pixels>,
        _request_layout: &mut Self::RequestLayoutState,
        window: &mut Window,
        cx: &mut App,
    ) -> Self::PrepaintState {
        Element::prepaint(&mut self.child, id, inspector_id, bounds, &mut (), window, cx)
    }

    fn paint(
        &mut self,
        id: Option<&GlobalElementId>,
        inspector_id: Option<&InspectorElementId>,
        bounds: Bounds<gpui::Pixels>,
        _request_layout: &mut Self::RequestLayoutState,
        _prepaint: &mut Self::PrepaintState,
        window: &mut Window,
        cx: &mut App,
    ) {
        let shared = self.shared.clone();
        window.on_key_event(move |event: &gpui::KeyDownEvent, phase, _, _| {
            if phase != DispatchPhase::Bubble {
                return;
            }
            emit(&shared, 1, "windowKeyDown", key_event_payload(&event.keystroke, Some(event.is_held)));
        });
        let shared = self.shared.clone();
        window.on_key_event(move |event: &gpui::KeyUpEvent, phase, _, _| {
            if phase != DispatchPhase::Bubble {
                return;
            }
            emit(&shared, 1, "windowKeyUp", key_event_payload(&event.keystroke, None));
        });
        Element::paint(
            &mut self.child,
            id,
            inspector_id,
            bounds,
            &mut (),
            &mut (),
            window,
            cx,
        )
    }
}

fn parse_style(node: &NodeSnapshot) -> Option<StyleDesc> {
    let style = node.style.as_ref()?;
    serde_json::from_value::<StyleDesc>(style.clone()).ok()
}

pub(crate) fn apply_interactive_style(
    el: gpui::Stateful<gpui::Div>,
    node: &NodeSnapshot,
) -> gpui::Stateful<gpui::Div> {
    let Some(style) = parse_style(node) else {
        return el;
    };
    style::apply_interactive_styles(el, &style)
}

pub(crate) fn attach_content<E: gpui::ParentElement>(
    mut el: E,
    node: &NodeSnapshot,
    tree: &TreeSnapshot,
    shared: &Arc<Shared>,
    window: &mut Window,
    cx: &mut App,
    depth: usize,
) -> E {
    if let Some(content) = &node.content {
        el = el.child(SharedString::from(content.clone()));
    }
    // `<input>` and `<textarea>` are plain GPUI containers in the static FFI
    // backend, so an empty editor needs its placeholder painted explicitly.
    // Bun's `custom_elements/input.rs::layout_text` draws the placeholder in
    // `0x8f8f8fff` whenever the editor value is empty; match that colour and
    // condition so placeholder text is visible instead of blank.
    if matches!(node.element_type.as_str(), "input" | "textarea") {
        let value_empty = node
            .custom_props
            .get("value")
            .and_then(Value::as_str)
            .unwrap_or("")
            .is_empty()
            && node.content.as_deref().unwrap_or("").is_empty();
        if value_empty {
            if let Some(placeholder) = node.custom_props.get("placeholder").and_then(Value::as_str) {
                if !placeholder.is_empty() {
                    el = el.child(
                        div()
                            .text_color(gpui::rgba(0x8f8f8fff))
                            .child(SharedString::from(placeholder.to_string())),
                    );
                }
            }
        }
    }
    if depth < 256 {
        for &child in &node.children {
            el = el.child(build_node(child, tree, shared, window, cx, depth + 1));
        }
    }
    el
}

fn build_node(
    id: u64,
    tree: &TreeSnapshot,
    shared: &Arc<Shared>,
    window: &mut Window,
    cx: &mut App,
    depth: usize,
) -> AnyElement {
    let Some(node) = tree.get(id) else {
        return div().into_any_element();
    };

    if node.element_type == "anchored" {
        return anchored::build(node, tree, shared, window, cx, depth);
    }

    // Motion: sync the retained track with this frame's description, then let
    // the interpolated values override the declared style (Bun applies the
    // animated frame to a resolved copy the same way).
    let now = Instant::now();
    let mut style = parse_style(node);
    if let Some(source) = node.custom_props.get("motion") {
        sync_motion_state(id, source, now);
        if let Some(animated) = motion_visible_style(id, now) {
            let mut resolved = style.unwrap_or_default();
            animated.apply_to(&mut resolved);
            style = Some(resolved);
        }
    }

    let mut el = div().id(gpui::ElementId::Integer(id));
    if let Some(style) = &style {
        el = style::apply_interactive_styles(el, style);
        if style::should_occlude(style) {
            // Match Bun's host container hitbox: `pointerEvents: "auto"` and
            // overlays steal the wheel; other painted surfaces let an ancestor
            // scroller keep it.
            el = if style.pointer_events.as_deref() == Some("auto") {
                el.occlude()
            } else {
                el.block_mouse_except_scroll()
            };
        }
        // Axis-specific overflow props override the shorthand, as in Bun's
        // build_host_container. Handles persist across renders so GPUI keeps
        // the scroll offset state.
        let resolved_x = style.overflow_x.as_deref().or(style.overflow.as_deref());
        let resolved_y = style.overflow_y.as_deref().or(style.overflow.as_deref());
        match (resolved_x == Some("scroll"), resolved_y == Some("scroll")) {
            (true, true) => {
                el = el.overflow_scroll().track_scroll(&scroll_handle_for(id));
            }
            (true, false) => {
                el = el
                    .flex()
                    .min_w_0()
                    .overflow_x_scroll()
                    .restrict_scroll_to_axis()
                    .track_scroll(&scroll_handle_for(id));
            }
            (false, true) => {
                el = el
                    .overflow_y_scroll()
                    .track_scroll(&scroll_handle_for(id));
            }
            (false, false) => {}
        }
    }
    if let Some(tab_index) = node
        .custom_props
        .get("tabIndex")
        .and_then(Value::as_i64)
        .and_then(|index| isize::try_from(index).ok())
    {
        el = el.tab_index(tab_index).tab_stop(tab_index >= 0);
    }
    if is_focusable(node) {
        if let Some(handle) = FOCUS_HANDLES.with(|handles| handles.borrow().get(&id).cloned()) {
            el = el.track_focus(&handle);
        }
    }
    el = apply_accessibility(el, node);
    el = attach_content(el, node, tree, shared, window, cx, depth);
    let el = wire_events(el, node, shared).into_any_element();
    if node.custom_props.contains_key("motion") {
        return MotionEmitter {
            child: el,
            id,
            has_listener: node
                .events
                .iter()
                .any(|event| event == "motionComplete"),
            shared: shared.clone(),
        }
        .into_any_element();
    }
    el
}

/// Wraps elements that declare a native motion track. Each paint advances the
/// track once (`MotionState::frame`); while it is interpolating the render loop
/// schedules the next frame (see `GpuiRootView::render`), and on the frame the
/// animation settles it emits `motionComplete` so `AnimatePresence` can
/// converge and remove exited children instead of leaving them mounted forever.
struct MotionEmitter {
    child: AnyElement,
    id: u64,
    has_listener: bool,
    shared: Arc<Shared>,
}

impl Element for MotionEmitter {
    type RequestLayoutState = ();
    type PrepaintState = ();

    fn id(&self) -> Option<gpui::ElementId> {
        None
    }

    fn source_location(&self) -> Option<&'static std::panic::Location<'static>> {
        None
    }

    fn request_layout(
        &mut self,
        id: Option<&GlobalElementId>,
        inspector_id: Option<&InspectorElementId>,
        window: &mut Window,
        cx: &mut App,
    ) -> (LayoutId, Self::RequestLayoutState) {
        Element::request_layout(&mut self.child, id, inspector_id, window, cx)
    }

    fn prepaint(
        &mut self,
        id: Option<&GlobalElementId>,
        inspector_id: Option<&InspectorElementId>,
        bounds: Bounds<gpui::Pixels>,
        _request_layout: &mut Self::RequestLayoutState,
        window: &mut Window,
        cx: &mut App,
    ) -> Self::PrepaintState {
        Element::prepaint(&mut self.child, id, inspector_id, bounds, &mut (), window, cx)
    }

    fn paint(
        &mut self,
        id: Option<&GlobalElementId>,
        inspector_id: Option<&InspectorElementId>,
        bounds: Bounds<gpui::Pixels>,
        _request_layout: &mut Self::RequestLayoutState,
        _prepaint: &mut Self::PrepaintState,
        window: &mut Window,
        cx: &mut App,
    ) {
        // One `frame` call per painted frame: reports whether the track is
        // still interpolating and whether it settled exactly on this frame.
        let now = Instant::now();
        let frame = MOTION_STATES.with(|states| {
            states
                .borrow_mut()
                .get_mut(&self.id)
                .map(|state| state.frame(now))
        });
        if let Some(frame) = frame {
            if frame.just_settled && self.has_listener {
                emit(
                    &self.shared,
                    self.id,
                    "motionComplete",
                    serde_json::json!({ "motionGeneration": frame.generation }),
                );
            }
        }
        Element::paint(&mut self.child, id, inspector_id, bounds, &mut (), &mut (), window, cx)
    }
}

fn emit(shared: &Arc<Shared>, element_id: u64, event_type: &str, extra: Value) {
    let mut payload = serde_json::Map::new();
    payload.insert("elementId".to_string(), Value::from(element_id));
    payload.insert("eventType".to_string(), Value::from(event_type.to_string()));
    if let Value::Object(fields) = extra {
        for (key, value) in fields {
            payload.insert(key, value);
        }
    }
    shared.emit_event(Value::Object(payload).to_string().into_bytes());
}

fn key_event_payload(keystroke: &gpui::Keystroke, is_held: Option<bool>) -> Value {
    let mut payload = serde_json::Map::new();
    payload.insert("key".to_string(), Value::from(keystroke.key.clone()));
    if let Some(key_char) = &keystroke.key_char {
        payload.insert("keyChar".to_string(), Value::from(key_char.clone()));
    }
    if let Some(is_held) = is_held {
        payload.insert("isHeld".to_string(), Value::from(is_held));
    }
    Value::Object(payload)
}

fn mouse_button_index(button: MouseButton) -> u32 {
    match button {
        MouseButton::Left => 0,
        MouseButton::Middle => 1,
        MouseButton::Right => 2,
        _ => 0,
    }
}

/// Wire the same event semantics as Bun's `renderer.rs` / `wire_standard_events`.
/// In particular `click` fires on primary mouse-up rather than mouse-down.
pub(crate) fn wire_events(
    mut el: gpui::Stateful<gpui::Div>,
    node: &NodeSnapshot,
    shared: &Arc<Shared>,
) -> gpui::Stateful<gpui::Div> {
    let id = node.id;
    let has = |name: &str| node.events.iter().any(|event| event == name);
    let buttons = [
        MouseButton::Left,
        MouseButton::Middle,
        MouseButton::Right,
    ];

    if has("click") {
        let shared = shared.clone();
        el = el.on_mouse_up(MouseButton::Left, move |event: &MouseUpEvent, _, _| {
            emit(
                &shared,
                id,
                "click",
                serde_json::json!({
                    "x": f64::from(f32::from(event.position.x)),
                    "y": f64::from(f32::from(event.position.y)),
                    "button": 0,
                    "clickCount": event.click_count,
                    "isRightClick": false,
                }),
            );
        });
    }
    if has("auxClick") {
        let shared = shared.clone();
        el = el.on_aux_click(move |event: &gpui::ClickEvent, _, _| {
            emit(
                &shared,
                id,
                "auxClick",
                serde_json::json!({
                    "x": f64::from(f32::from(event.position().x)),
                    "y": f64::from(f32::from(event.position().y)),
                    "button": if event.is_right_click() { 2 } else { 0 },
                    "clickCount": event.click_count(),
                    "isRightClick": event.is_right_click(),
                }),
            );
        });
    }
    if has("mouseDown") {
        for &button in &buttons {
            let shared = shared.clone();
            el = el.on_mouse_down(button, move |event: &MouseDownEvent, _, _| {
                emit(
                    &shared,
                    id,
                    "mouseDown",
                    serde_json::json!({
                        "x": f64::from(f32::from(event.position.x)),
                        "y": f64::from(f32::from(event.position.y)),
                        "button": mouse_button_index(event.button),
                        "clickCount": event.click_count,
                    }),
                );
            });
        }
    }
    if has("mouseUp") {
        for &button in &buttons {
            let shared = shared.clone();
            el = el.on_mouse_up(button, move |event: &MouseUpEvent, _, _| {
                emit(
                    &shared,
                    id,
                    "mouseUp",
                    serde_json::json!({
                        "x": f64::from(f32::from(event.position.x)),
                        "y": f64::from(f32::from(event.position.y)),
                        "button": mouse_button_index(event.button),
                        "clickCount": event.click_count,
                    }),
                );
            });
        }
    }
    if has("mouseMove") {
        let shared = shared.clone();
        el = el.on_mouse_move(move |event: &MouseMoveEvent, _, _| {
            let mut payload = serde_json::Map::new();
            payload.insert("x".to_string(), Value::from(f64::from(f32::from(event.position.x))));
            payload.insert("y".to_string(), Value::from(f64::from(f32::from(event.position.y))));
            if let Some(button) = event.pressed_button {
                payload.insert("pressedButton".to_string(), Value::from(mouse_button_index(button)));
            }
            emit(&shared, id, "mouseMove", Value::Object(payload));
        });
    }
    if has("mouseEnter") || has("mouseLeave") {
        let shared_enter = shared.clone();
        let shared_leave = shared.clone();
        let enter = has("mouseEnter");
        let leave = has("mouseLeave");
        el = el.on_hover(move |&hovered, _, _| {
            if hovered && enter {
                emit(&shared_enter, id, "mouseEnter", serde_json::json!({"hovered": true}));
            } else if !hovered && leave {
                emit(&shared_leave, id, "mouseLeave", serde_json::json!({"hovered": false}));
            }
        });
    }
    if has("mouseDownOutside") {
        let shared = shared.clone();
        el = el.on_mouse_down_out(move |event: &MouseDownEvent, _, _| {
            emit(
                &shared,
                id,
                "mouseDownOutside",
                serde_json::json!({
                    "x": f64::from(f32::from(event.position.x)),
                    "y": f64::from(f32::from(event.position.y)),
                    "button": mouse_button_index(event.button),
                }),
            );
        });
    }
    if has("fileDrop") {
        let shared = shared.clone();
        el = el.on_drop(move |dropped: &ExternalPaths, window, _cx| {
            // `to_string_lossy` would invent a path that does not exist on
            // disk, so only keep valid UTF-8 paths, like Bun's file_drop_paths.
            let paths: Vec<String> = dropped
                .paths()
                .iter()
                .filter_map(|path| path.to_str().map(String::from))
                .collect();
            if paths.is_empty() {
                return;
            }
            let position = window.mouse_position();
            emit(
                &shared,
                id,
                "fileDrop",
                serde_json::json!({
                    "x": f64::from(f32::from(position.x)),
                    "y": f64::from(f32::from(position.y)),
                    "paths": paths,
                }),
            );
        });
    }
    if has("scroll") {
        let shared = shared.clone();
        el = el.on_scroll(move |event: &ScrollEvent, _, _| {
            let line_height = px(20.0);
            let pixel_delta = event.delta.pixel_delta(line_height);
            let touch_phase = match event.touch_phase {
                gpui::TouchPhase::Started => "started",
                gpui::TouchPhase::Moved => "moved",
                gpui::TouchPhase::Ended => "ended",
                gpui::TouchPhase::Cancelled => "cancelled",
            };
            emit(
                &shared,
                id,
                "scroll",
                serde_json::json!({
                    "x": f64::from(f32::from(event.position.x)),
                    "y": f64::from(f32::from(event.position.y)),
                    "deltaX": f64::from(f32::from(pixel_delta.x)),
                    "deltaY": f64::from(f32::from(pixel_delta.y)),
                    "precise": event.delta.precise(),
                    "touchPhase": touch_phase,
                }),
            );
        });
    }
    if has("keyDown") {
        let shared = shared.clone();
        el = el.on_key_down(move |event: &gpui::KeyDownEvent, _, _| {
            emit(&shared, id, "keyDown", key_event_payload(&event.keystroke, Some(event.is_held)));
        });
    }
    if has("keyUp") {
        let shared = shared.clone();
        el = el.on_key_up(move |event: &gpui::KeyUpEvent, _, _| {
            emit(&shared, id, "keyUp", key_event_payload(&event.keystroke, None));
        });
    }
    el
}

pub(crate) fn apply_accessibility(
    mut el: gpui::Stateful<gpui::Div>,
    node: &NodeSnapshot,
) -> gpui::Stateful<gpui::Div> {
    if let Some(label) = node.custom_props.get("aria-label").and_then(Value::as_str) {
        el = el.aria_label(SharedString::from(label.to_string()));
    }
    if let Some(role) = node.custom_props.get("role").and_then(Value::as_str) {
        el = el.role(aria_role(role));
    }
    el
}

fn aria_role(name: &str) -> gpui::Role {
    match name {
        "button" => gpui::Role::Button,
        "checkbox" => gpui::Role::CheckBox,
        "combobox" => gpui::Role::ComboBox,
        "dialog" => gpui::Role::Dialog,
        "listbox" => gpui::Role::List,
        "menu" => gpui::Role::Menu,
        "menuitem" => gpui::Role::MenuItem,
        "option" => gpui::Role::ListItem,
        "textbox" => gpui::Role::GenericContainer,
        "tooltip" => gpui::Role::Tooltip,
        _ => gpui::Role::GenericContainer,
    }
}
