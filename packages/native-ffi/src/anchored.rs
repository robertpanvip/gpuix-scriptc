//! Bun-compatible `<anchored>` custom element for deferred, trigger-relative
//! floating layers.
//!
//! Ported from `packages/native/src/custom_elements/anchored.rs` so the static
//! FFI backend uses GPUI's own anchored positioning, window snapping, deferred
//! stacking, and occlusion instead of a separate coordinate approximation.

use std::sync::Arc;

use gpui::{
    Anchor, AnyElement, App, Pixels, Point, SharedString, Window, deferred, div, point,
    prelude::*, px, rgb,
};
use serde_json::Value;

use crate::gpui_view::{Shared, apply_accessibility, apply_interactive_style, attach_content, wire_events};
use crate::retained::{NodeSnapshot, TreeSnapshot};
use crate::style::StyleDesc;

#[derive(Debug, Clone, Copy, Default)]
enum AnchorPoint {
    #[default]
    TopLeft,
    TopCenter,
    TopRight,
    RightCenter,
    BottomRight,
    BottomCenter,
    BottomLeft,
    LeftCenter,
}

impl AnchorPoint {
    fn from_str(value: &str) -> Option<Self> {
        Some(match value {
            "topLeft" => Self::TopLeft,
            "topCenter" => Self::TopCenter,
            "topRight" => Self::TopRight,
            "rightCenter" => Self::RightCenter,
            "bottomRight" => Self::BottomRight,
            "bottomCenter" => Self::BottomCenter,
            "bottomLeft" => Self::BottomLeft,
            "leftCenter" => Self::LeftCenter,
            _ => return None,
        })
    }

    fn as_gpui(self) -> Anchor {
        match self {
            Self::TopLeft => Anchor::TopLeft,
            Self::TopCenter => Anchor::TopCenter,
            Self::TopRight => Anchor::TopRight,
            Self::RightCenter => Anchor::RightCenter,
            Self::BottomRight => Anchor::BottomRight,
            Self::BottomCenter => Anchor::BottomCenter,
            Self::BottomLeft => Anchor::BottomLeft,
            Self::LeftCenter => Anchor::LeftCenter,
        }
    }
}

#[derive(Debug, Clone, Copy, Default)]
enum Side {
    Top,
    Right,
    #[default]
    Bottom,
    Left,
}

impl Side {
    fn from_str(value: &str) -> Self {
        match value {
            "top" => Self::Top,
            "right" => Self::Right,
            "left" => Self::Left,
            _ => Self::Bottom,
        }
    }
}

#[derive(Debug, Clone, Copy, Default)]
enum Alignment {
    #[default]
    Start,
    Center,
    End,
}

impl Alignment {
    fn from_str(value: &str) -> Self {
        match value {
            "center" => Self::Center,
            "end" => Self::End,
            _ => Self::Start,
        }
    }
}

#[derive(Debug, Clone, Copy, Default)]
enum FitMode {
    Switch,
    #[default]
    Snap,
}

impl FitMode {
    fn from_str(value: &str) -> Self {
        if value == "switch" {
            Self::Switch
        } else {
            Self::Snap
        }
    }
}

#[derive(Debug, Clone)]
struct AnchoredSpec {
    position: Option<(f32, f32)>,
    side: Side,
    align: Alignment,
    anchor: Option<AnchorPoint>,
    gap: f32,
    offset: (f32, f32),
    fit: FitMode,
    snap_margin: f32,
    deferred: bool,
    priority: usize,
    occlude: bool,
    fill_window: bool,
}

impl Default for AnchoredSpec {
    fn default() -> Self {
        Self {
            position: None,
            side: Side::Bottom,
            align: Alignment::Start,
            anchor: None,
            gap: 0.0,
            offset: (0.0, 0.0),
            fit: FitMode::Snap,
            snap_margin: 8.0,
            deferred: true,
            priority: 1,
            occlude: true,
            fill_window: false,
        }
    }
}

impl AnchoredSpec {
    fn from_node(node: &NodeSnapshot) -> Self {
        let mut spec = Self::default();
        let prop = |key: &str| node.custom_props.get(key);
        if let Some(v) = prop("position") {
            spec.position = v.as_object().and_then(|position| {
                Some((position.get("x")?.as_f64()? as f32, position.get("y")?.as_f64()? as f32))
            });
        }
        if let Some(v) = prop("side").and_then(Value::as_str) {
            spec.side = Side::from_str(v);
        }
        if let Some(v) = prop("align").and_then(Value::as_str) {
            spec.align = Alignment::from_str(v);
        }
        if let Some(v) = prop("anchor").and_then(Value::as_str) {
            spec.anchor = AnchorPoint::from_str(v);
        }
        if let Some(v) = prop("gap").and_then(Value::as_f64) {
            spec.gap = v as f32;
        }
        if let Some(v) = prop("offset") {
            spec.offset = v
                .as_object()
                .map(|offset| {
                    (
                        offset.get("x").and_then(Value::as_f64).unwrap_or(0.0) as f32,
                        offset.get("y").and_then(Value::as_f64).unwrap_or(0.0) as f32,
                    )
                })
                .unwrap_or_default();
        }
        if let Some(v) = prop("fit").and_then(Value::as_str) {
            spec.fit = FitMode::from_str(v);
        }
        if let Some(v) = prop("snapMargin").and_then(Value::as_f64) {
            spec.snap_margin = v as f32;
        }
        if let Some(v) = prop("deferred").and_then(Value::as_bool) {
            spec.deferred = v;
        }
        if let Some(v) = prop("priority").and_then(Value::as_u64) {
            spec.priority = usize::try_from(v).unwrap_or(1);
        }
        if let Some(v) = prop("occlude").and_then(Value::as_bool) {
            spec.occlude = v;
        }
        spec.fill_window = prop("fill").and_then(Value::as_str) == Some("window");
        spec
    }

    fn resolved_anchor(&self) -> AnchorPoint {
        if let Some(anchor) = self.anchor {
            return anchor;
        }
        match (self.side, self.align) {
            (Side::Top, Alignment::Start) => AnchorPoint::BottomLeft,
            (Side::Top, Alignment::Center) => AnchorPoint::BottomCenter,
            (Side::Top, Alignment::End) => AnchorPoint::BottomRight,
            (Side::Right, Alignment::Start) => AnchorPoint::TopLeft,
            (Side::Right, Alignment::Center) => AnchorPoint::LeftCenter,
            (Side::Right, Alignment::End) => AnchorPoint::BottomLeft,
            (Side::Bottom, Alignment::Start) => AnchorPoint::TopLeft,
            (Side::Bottom, Alignment::Center) => AnchorPoint::TopCenter,
            (Side::Bottom, Alignment::End) => AnchorPoint::TopRight,
            (Side::Left, Alignment::Start) => AnchorPoint::TopRight,
            (Side::Left, Alignment::Center) => AnchorPoint::RightCenter,
            (Side::Left, Alignment::End) => AnchorPoint::BottomRight,
        }
    }

    fn resolved_offset(&self) -> Point<Pixels> {
        let (side_x, side_y) = match self.side {
            Side::Top => (0.0, -self.gap),
            Side::Right => (self.gap, 0.0),
            Side::Bottom => (0.0, self.gap),
            Side::Left => (-self.gap, 0.0),
        };
        point(px(side_x + self.offset.0), px(side_y + self.offset.1))
    }

    fn wrap_at_trigger(&self, layer: AnyElement) -> AnyElement {
        match (self.side, self.align) {
            (Side::Top, Alignment::Start) => div()
                .absolute()
                .top_0()
                .left_0()
                .size_0()
                .child(layer)
                .into_any_element(),
            (Side::Top, Alignment::Center) => div()
                .absolute()
                .top_0()
                .left_0()
                .h_0()
                .w_full()
                .flex()
                .justify_center()
                .child(layer)
                .into_any_element(),
            (Side::Top, Alignment::End) => div()
                .absolute()
                .top_0()
                .right_0()
                .size_0()
                .child(layer)
                .into_any_element(),
            (Side::Right, Alignment::Start) => div()
                .absolute()
                .top_0()
                .right_0()
                .size_0()
                .child(layer)
                .into_any_element(),
            (Side::Right, Alignment::Center) => div()
                .absolute()
                .top_0()
                .right_0()
                .w_0()
                .h_full()
                .flex()
                .items_center()
                .child(layer)
                .into_any_element(),
            (Side::Right, Alignment::End) => div()
                .absolute()
                .bottom_0()
                .right_0()
                .size_0()
                .child(layer)
                .into_any_element(),
            (Side::Bottom, Alignment::Start) => div()
                .absolute()
                .bottom_0()
                .left_0()
                .size_0()
                .child(layer)
                .into_any_element(),
            (Side::Bottom, Alignment::Center) => div()
                .absolute()
                .bottom_0()
                .left_0()
                .h_0()
                .w_full()
                .flex()
                .justify_center()
                .child(layer)
                .into_any_element(),
            (Side::Bottom, Alignment::End) => div()
                .absolute()
                .bottom_0()
                .right_0()
                .size_0()
                .child(layer)
                .into_any_element(),
            (Side::Left, Alignment::Start) => div()
                .absolute()
                .top_0()
                .left_0()
                .size_0()
                .child(layer)
                .into_any_element(),
            (Side::Left, Alignment::Center) => div()
                .absolute()
                .top_0()
                .left_0()
                .w_0()
                .h_full()
                .flex()
                .items_center()
                .child(layer)
                .into_any_element(),
            (Side::Left, Alignment::End) => div()
                .absolute()
                .bottom_0()
                .left_0()
                .size_0()
                .child(layer)
                .into_any_element(),
        }
    }
}

fn parse_style(node: &NodeSnapshot) -> Option<StyleDesc> {
    let style = node.style.as_ref()?;
    serde_json::from_value::<StyleDesc>(style.clone()).ok()
}

pub fn build(
    node: &NodeSnapshot,
    tree: &TreeSnapshot,
    shared: &Arc<Shared>,
    window: &mut Window,
    cx: &mut App,
    depth: usize,
) -> AnyElement {
    let spec = AnchoredSpec::from_node(node);
    let style = parse_style(node);

    // The overlay, not the trigger, is what a user clicks, so it owns its own
    // GPUI element id and painted box.
    let mut content = div()
        .id(SharedString::from(format!("__pan_anchored_{}", node.id)))
        .flex_col();
    if style.is_some() {
        content = apply_interactive_style(content, node);
    }
    if spec.fill_window {
        // `anchored()` is absolute and sized by its content, so a percentage
        // size has nothing to resolve against. Applied after the JS style so
        // it always wins over width/height.
        let viewport = window.viewport_size();
        content = content.w(viewport.width).h(viewport.height);
    }
    content = apply_accessibility(content, node);
    content = wire_events(content, node, shared);
    // Deferred overlays paint over the window blur. A missing fill lets the
    // page show through the card. Force an opaque surface when JS omitted one.
    // An explicit transparent fill opts out (e.g. a dialog portal).
    let declares_fill = style.as_ref().and_then(StyleDesc::resolved_background).is_some();
    if !declares_fill {
        content = content.bg(rgb(0x1A1A1A));
    }
    if spec.occlude {
        content = content.occlude();
    }
    content = attach_content(content, node, tree, shared, window, cx, depth);

    let mut anchored = gpui::anchored();
    if spec.fill_window {
        anchored = anchored
            .anchor(Anchor::TopLeft)
            .position(point(px(0.0), px(0.0)));
    } else {
        anchored = anchored
            .anchor(spec.resolved_anchor().as_gpui())
            .offset(spec.resolved_offset());
        if let Some((x, y)) = spec.position {
            anchored = anchored.position(point(px(x), px(y)));
        }
        if matches!(spec.fit, FitMode::Snap) {
            anchored = anchored.snap_to_window_with_margin(px(spec.snap_margin));
        }
    }

    let anchored = anchored.child(content);
    let layer = if spec.deferred {
        deferred(anchored)
            .with_priority(spec.priority)
            .into_any_element()
    } else {
        anchored.into_any_element()
    };

    if spec.position.is_some() || spec.fill_window {
        layer
    } else {
        spec.wrap_at_trigger(layer)
    }
}
