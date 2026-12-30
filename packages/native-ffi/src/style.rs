//! Bun-compatible style description and GPUI style application.
//!
//! Ported from `packages/native/src/style.rs` and
//! `packages/native/src/renderer.rs::apply_styles` so the static FFI backend
//! paints the same layout, colours, shadows, and interaction refinements as
//! the original Bun/napi-rs renderer.

use serde::{Deserialize, Deserializer, Serialize};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum FontWeightValue {
    Num(f64),
    Str(String),
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BoxShadowValue {
    pub offset_x: f64,
    pub offset_y: f64,
    pub blur_radius: f64,
    pub spread_radius: f64,
    pub color: String,
    #[serde(default)]
    pub inset: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum BoxShadowValues {
    Many(Vec<BoxShadowValue>),
    One(BoxShadowValue),
}

impl BoxShadowValues {
    pub fn as_slice(&self) -> &[BoxShadowValue] {
        match self {
            Self::Many(shadows) => shadows,
            Self::One(shadow) => std::slice::from_ref(shadow),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LinearGradientStopValue {
    pub color: String,
    pub position: f64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type")]
pub enum GradientValue {
    #[serde(rename = "linear-gradient")]
    LinearGradient {
        angle: f64,
        stops: [LinearGradientStopValue; 2],
        #[serde(rename = "colorSpace")]
        color_space: Option<String>,
    },
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum BackgroundValue {
    Color(String),
    Gradient(Box<GradientValue>),
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(untagged)]
pub enum DimensionValue {
    Pixels(f64),
    Percentage(f64),
    Auto,
}

impl Default for DimensionValue {
    fn default() -> Self {
        Self::Auto
    }
}

impl<'de> Deserialize<'de> for DimensionValue {
    fn deserialize<D>(deserializer: D) -> Result<Self, D::Error>
    where
        D: Deserializer<'de>,
    {
        use serde::de::{self, Visitor};

        struct DimensionVisitor;

        impl<'de> Visitor<'de> for DimensionVisitor {
            type Value = DimensionValue;

            fn expecting(&self, formatter: &mut std::fmt::Formatter) -> std::fmt::Result {
                formatter.write_str("a number or a string like '100%' or 'auto'")
            }

            fn visit_f64<E>(self, v: f64) -> Result<Self::Value, E>
            where
                E: de::Error,
            {
                Ok(DimensionValue::Pixels(v))
            }

            fn visit_i64<E>(self, v: i64) -> Result<Self::Value, E>
            where
                E: de::Error,
            {
                Ok(DimensionValue::Pixels(v as f64))
            }

            fn visit_u64<E>(self, v: u64) -> Result<Self::Value, E>
            where
                E: de::Error,
            {
                Ok(DimensionValue::Pixels(v as f64))
            }

            fn visit_str<E>(self, v: &str) -> Result<Self::Value, E>
            where
                E: de::Error,
            {
                if v == "auto" {
                    Ok(DimensionValue::Auto)
                } else if let Some(num_str) = v.strip_suffix('%') {
                    match num_str.parse::<f64>() {
                        Ok(n) => Ok(DimensionValue::Percentage(n / 100.0)),
                        Err(_) => Err(de::Error::custom(format!("invalid percentage: {v}"))),
                    }
                } else {
                    match v.parse::<f64>() {
                        Ok(n) => Ok(DimensionValue::Pixels(n)),
                        Err(_) => Err(de::Error::custom(format!("invalid dimension: {v}"))),
                    }
                }
            }
        }

        deserializer.deserialize_any(DimensionVisitor)
    }
}

#[derive(Debug, Clone, Default, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StyleDesc {
    pub display: Option<String>,
    pub visibility: Option<String>,

    pub flex_direction: Option<String>,
    pub flex_wrap: Option<String>,
    pub flex_grow: Option<f64>,
    pub flex_shrink: Option<f64>,
    pub flex_basis: Option<f64>,
    pub align_items: Option<String>,
    pub align_self: Option<String>,
    pub align_content: Option<String>,
    pub justify_content: Option<String>,
    pub gap: Option<f64>,
    pub row_gap: Option<f64>,
    pub column_gap: Option<f64>,
    pub grid_template_columns: Option<f64>,
    pub grid_template_rows: Option<f64>,
    pub grid_column_min: Option<String>,
    pub grid_row_min: Option<String>,

    pub width: Option<DimensionValue>,
    pub height: Option<DimensionValue>,
    pub min_width: Option<DimensionValue>,
    pub min_height: Option<DimensionValue>,
    pub max_width: Option<DimensionValue>,
    pub max_height: Option<DimensionValue>,

    pub padding: Option<f64>,
    pub padding_top: Option<f64>,
    pub padding_right: Option<f64>,
    pub padding_bottom: Option<f64>,
    pub padding_left: Option<f64>,

    pub margin: Option<f64>,
    pub margin_top: Option<f64>,
    pub margin_right: Option<f64>,
    pub margin_bottom: Option<f64>,
    pub margin_left: Option<f64>,

    pub position: Option<String>,
    pub top: Option<f64>,
    pub right: Option<f64>,
    pub bottom: Option<f64>,
    pub left: Option<f64>,

    pub background: Option<BackgroundValue>,
    pub background_color: Option<String>,
    pub color: Option<String>,
    pub opacity: Option<f64>,

    pub border_width: Option<f64>,
    pub border_top_width: Option<f64>,
    pub border_right_width: Option<f64>,
    pub border_bottom_width: Option<f64>,
    pub border_left_width: Option<f64>,
    pub border_color: Option<String>,
    pub border_radius: Option<f64>,
    pub border_top_left_radius: Option<f64>,
    pub border_top_right_radius: Option<f64>,
    pub border_bottom_left_radius: Option<f64>,
    pub border_bottom_right_radius: Option<f64>,
    pub box_shadow: Option<BoxShadowValues>,
    pub border_style: Option<String>,
    pub aspect_ratio: Option<f64>,
    pub outline_width: Option<f64>,
    pub outline_color: Option<String>,
    pub outline_offset: Option<f64>,

    pub font_size: Option<f64>,
    pub font_family: Option<String>,
    pub font_weight: Option<FontWeightValue>,
    pub text_align: Option<String>,
    pub line_height: Option<f64>,
    pub white_space: Option<String>,
    pub text_overflow: Option<String>,
    pub line_clamp: Option<f64>,
    pub text_decoration: Option<String>,

    pub overflow: Option<String>,
    pub overflow_x: Option<String>,
    pub overflow_y: Option<String>,
    pub scrollbar_color: Option<String>,
    pub scrollbar_width: Option<f64>,

    pub cursor: Option<String>,
    pub pointer_events: Option<String>,

    pub user_select: Option<String>,
    pub selection_color: Option<String>,

    pub hover: Option<Box<StyleDesc>>,
    pub active: Option<Box<StyleDesc>>,
    pub focus_visible: Option<Box<StyleDesc>>,
    pub keyboard_focus_dim: Option<bool>,
}

pub fn parse_color_rgba(value: &str) -> Option<gpui::Rgba> {
    let parsed = csscolorparser::parse(value).ok()?.clamp();
    Some(gpui::Rgba {
        r: parsed.r,
        g: parsed.g,
        b: parsed.b,
        a: parsed.a,
    })
}

impl BackgroundValue {
    pub fn resolve(&self) -> Option<gpui::Background> {
        match self {
            Self::Color(value) => parse_color_rgba(value).map(Into::into),
            Self::Gradient(gradient) => {
                let GradientValue::LinearGradient {
                    angle,
                    stops,
                    color_space,
                } = gradient.as_ref();
                let angle = *angle as f32;
                let [from, to] = stops;
                let from_position = from.position as f32;
                let to_position = to.position as f32;
                if !angle.is_finite()
                    || !(0.0..=1.0).contains(&from_position)
                    || !(0.0..=1.0).contains(&to_position)
                {
                    return None;
                }

                let color_space = match color_space.as_deref() {
                    None | Some("srgb") => gpui::ColorSpace::Srgb,
                    Some("oklab") => gpui::ColorSpace::Oklab,
                    _ => return None,
                };
                Some(
                    gpui::linear_gradient(
                        angle,
                        gpui::linear_color_stop(parse_color_rgba(&from.color)?, from_position),
                        gpui::linear_color_stop(parse_color_rgba(&to.color)?, to_position),
                    )
                    .color_space(color_space),
                )
            }
        }
    }
}

impl StyleDesc {
    pub fn has_background(&self) -> bool {
        self.background_color.is_some() || self.background.is_some()
    }

    pub fn resolved_background(&self) -> Option<gpui::Background> {
        if let Some(value) = self.background_color.as_deref() {
            return parse_color_rgba(value).map(Into::into);
        }
        self.background.as_ref()?.resolve()
    }
}

pub fn should_occlude(style: &StyleDesc) -> bool {
    match style.pointer_events.as_deref() {
        Some("none") => return false,
        Some("auto") => return true,
        _ => {}
    }
    if matches!(style.position.as_deref(), Some("absolute") | Some("fixed")) {
        return true;
    }
    if !style.has_background() {
        return false;
    }
    match style.resolved_background() {
        Some(background) => !background.is_transparent(),
        None => true,
    }
}

pub fn parse_cursor(name: &str) -> Option<gpui::CursorStyle> {
    use gpui::CursorStyle;
    Some(match name {
        "default" | "auto" => CursorStyle::Arrow,
        "pointer" => CursorStyle::PointingHand,
        "text" => CursorStyle::IBeam,
        "vertical-text" => CursorStyle::IBeamCursorForVerticalLayout,
        "crosshair" => CursorStyle::Crosshair,
        "grab" => CursorStyle::OpenHand,
        "grabbing" | "move" | "all-scroll" => CursorStyle::ClosedHand,
        "col-resize" => CursorStyle::ResizeColumn,
        "row-resize" => CursorStyle::ResizeRow,
        "ew-resize" => CursorStyle::ResizeLeftRight,
        "ns-resize" => CursorStyle::ResizeUpDown,
        "nwse-resize" | "nw-resize" | "se-resize" => CursorStyle::ResizeUpLeftDownRight,
        "nesw-resize" | "ne-resize" | "sw-resize" => CursorStyle::ResizeUpRightDownLeft,
        "w-resize" => CursorStyle::ResizeLeft,
        "e-resize" => CursorStyle::ResizeRight,
        "n-resize" => CursorStyle::ResizeUp,
        "s-resize" => CursorStyle::ResizeDown,
        "not-allowed" | "no-drop" => CursorStyle::OperationNotAllowed,
        "alias" => CursorStyle::DragLink,
        "copy" => CursorStyle::DragCopy,
        "context-menu" => CursorStyle::ContextualMenu,
        _ => return None,
    })
}

pub fn parse_font_weight(value: &FontWeightValue) -> gpui::FontWeight {
    match value {
        FontWeightValue::Num(n) => gpui::FontWeight((*n as f32).clamp(1.0, 1000.0)),
        FontWeightValue::Str(s) => {
            let lower = s.trim().to_ascii_lowercase();
            match lower.as_str() {
                "100" | "thin" => gpui::FontWeight(100.0),
                "200" | "extralight" | "extra-light" => gpui::FontWeight(200.0),
                "300" | "light" => gpui::FontWeight(300.0),
                "400" | "normal" => gpui::FontWeight(400.0),
                "500" | "medium" => gpui::FontWeight(500.0),
                "600" | "semibold" | "semi-bold" => gpui::FontWeight(600.0),
                "700" | "bold" => gpui::FontWeight(700.0),
                "800" | "extrabold" | "extra-bold" => gpui::FontWeight(800.0),
                "900" | "black" => gpui::FontWeight(900.0),
                _ => lower
                    .parse::<f32>()
                    .map(|n| gpui::FontWeight(n.clamp(1.0, 1000.0)))
                    .unwrap_or(gpui::FontWeight(400.0)),
            }
        }
    }
}

fn apply_dimension<E: gpui::Styled>(el: E, value: &DimensionValue, field: &str) -> E {
    match (field, value) {
        ("w", DimensionValue::Pixels(v)) => el.w(gpui::px(*v as f32)),
        ("w", DimensionValue::Percentage(v)) => el.w(gpui::relative(*v as f32)),
        ("h", DimensionValue::Pixels(v)) => el.h(gpui::px(*v as f32)),
        ("h", DimensionValue::Percentage(v)) => el.h(gpui::relative(*v as f32)),
        ("min_w", DimensionValue::Pixels(v)) => el.min_w(gpui::px(*v as f32)),
        ("min_w", DimensionValue::Percentage(v)) => el.min_w(gpui::relative(*v as f32)),
        ("min_h", DimensionValue::Pixels(v)) => el.min_h(gpui::px(*v as f32)),
        ("min_h", DimensionValue::Percentage(v)) => el.min_h(gpui::relative(*v as f32)),
        ("max_w", DimensionValue::Pixels(v)) => el.max_w(gpui::px(*v as f32)),
        ("max_w", DimensionValue::Percentage(v)) => el.max_w(gpui::relative(*v as f32)),
        ("max_h", DimensionValue::Pixels(v)) => el.max_h(gpui::px(*v as f32)),
        ("max_h", DimensionValue::Percentage(v)) => el.max_h(gpui::relative(*v as f32)),
        _ => el,
    }
}

pub fn apply_interactive_styles<E>(mut el: E, style: &StyleDesc) -> E
where
    E: gpui::Styled + gpui::StatefulInteractiveElement,
{
    el = apply_styles(el, style);
    if let Some(hover_style) = style.hover.as_deref() {
        el = el.hover(|refinement| apply_styles(refinement, hover_style));
    }
    if let Some(active_style) = style.active.as_deref() {
        el = el.active(|refinement| apply_styles(refinement, active_style));
    }
    el
}

pub fn apply_styles<E: gpui::Styled>(mut el: E, style: &StyleDesc) -> E {
    match style.display.as_deref() {
        Some("flex") => el = el.flex(),
        Some("grid") => el = el.grid(),
        _ => {}
    }
    if let Some(cols) = style.grid_template_columns {
        let count = cols.round().clamp(1.0, 64.0) as u16;
        el = match style.grid_column_min.as_deref() {
            Some("min-content") => el.grid_cols_min_content(count),
            Some("max-content") => el.grid_cols_max_content(count),
            _ => el.grid_cols(count),
        };
    }
    if let Some(rows) = style.grid_template_rows {
        let count = rows.round().clamp(1.0, 64.0) as u16;
        el = match style.grid_row_min.as_deref() {
            Some("min-content") => el.grid_rows_min_content(count),
            Some("max-content") => el.grid_rows_max_content(count),
            _ => el.grid_rows(count),
        };
    }
    match style.flex_direction.as_deref() {
        Some("column") => el = el.flex_col(),
        Some("row") => el = el.flex_row(),
        _ => {}
    }
    match style.flex_wrap.as_deref() {
        Some("wrap") => el = el.flex_wrap(),
        Some("wrap-reverse") => el = el.flex_wrap_reverse(),
        Some("nowrap") => el = el.flex_nowrap(),
        _ => {}
    }
    if let Some(grow) = style.flex_grow {
        el.style().flex_grow = Some(grow as f32);
    }
    if let Some(shrink) = style.flex_shrink {
        el.style().flex_shrink = Some(shrink as f32);
    }
    if let Some(basis) = style.flex_basis {
        el = el.flex_basis(gpui::px(basis as f32));
    }
    match style.align_items.as_deref() {
        Some("center") => el = el.items_center(),
        Some("start") | Some("flex-start") => el = el.items_start(),
        Some("end") | Some("flex-end") => el = el.items_end(),
        Some("stretch") => el = el.items_stretch(),
        Some("baseline") => el = el.items_baseline(),
        _ => {}
    }
    match style.align_content.as_deref() {
        Some("center") => el = el.content_center(),
        Some("start") | Some("flex-start") => el = el.content_start(),
        Some("end") | Some("flex-end") => el = el.content_end(),
        Some("between") | Some("space-between") => el = el.content_between(),
        Some("around") | Some("space-around") => el = el.content_around(),
        Some("evenly") | Some("space-evenly") => el = el.content_evenly(),
        Some("stretch") => el = el.content_stretch(),
        Some("normal") => el = el.content_normal(),
        _ => {}
    }
    match style.justify_content.as_deref() {
        Some("center") => el = el.justify_center(),
        Some("start") | Some("flex-start") => el = el.justify_start(),
        Some("end") | Some("flex-end") => el = el.justify_end(),
        Some("between") | Some("space-between") => el = el.justify_between(),
        Some("around") | Some("space-around") => el = el.justify_around(),
        Some("evenly") | Some("space-evenly") => el = el.justify_evenly(),
        _ => {}
    }
    match style.align_self.as_deref() {
        Some("center") => el.style().align_self = Some(gpui::AlignItems::Center),
        Some("start") | Some("flex-start") => el.style().align_self = Some(gpui::AlignItems::FlexStart),
        Some("end") | Some("flex-end") => el.style().align_self = Some(gpui::AlignItems::FlexEnd),
        Some("stretch") => el.style().align_self = Some(gpui::AlignItems::Stretch),
        Some("baseline") => el.style().align_self = Some(gpui::AlignItems::Baseline),
        _ => {}
    }
    if let Some(gap) = style.gap {
        el = el.gap(gpui::px(gap as f32));
    }
    if let Some(gap) = style.row_gap {
        el = el.gap_y(gpui::px(gap as f32));
    }
    if let Some(gap) = style.column_gap {
        el = el.gap_x(gpui::px(gap as f32));
    }
    if let Some(ref w) = style.width {
        el = apply_dimension(el, w, "w");
    }
    if let Some(ref h) = style.height {
        el = apply_dimension(el, h, "h");
    }
    if let Some(ref min_w) = style.min_width {
        el = apply_dimension(el, min_w, "min_w");
    }
    if let Some(ref min_h) = style.min_height {
        el = apply_dimension(el, min_h, "min_h");
    }
    if let Some(ref max_w) = style.max_width {
        el = apply_dimension(el, max_w, "max_w");
    }
    if let Some(ref max_h) = style.max_height {
        el = apply_dimension(el, max_h, "max_h");
    }
    if let Some(p) = style.padding {
        el = el.p(gpui::px(p as f32));
    }
    if let Some(v) = style.padding_top { el = el.pt(gpui::px(v as f32)); }
    if let Some(v) = style.padding_right { el = el.pr(gpui::px(v as f32)); }
    if let Some(v) = style.padding_bottom { el = el.pb(gpui::px(v as f32)); }
    if let Some(v) = style.padding_left { el = el.pl(gpui::px(v as f32)); }
    if let Some(v) = style.margin { el = el.m(gpui::px(v as f32)); }
    if let Some(v) = style.margin_top { el = el.mt(gpui::px(v as f32)); }
    if let Some(v) = style.margin_right { el = el.mr(gpui::px(v as f32)); }
    if let Some(v) = style.margin_bottom { el = el.mb(gpui::px(v as f32)); }
    if let Some(v) = style.margin_left { el = el.ml(gpui::px(v as f32)); }

    match style.position.as_deref() {
        Some("absolute") | Some("fixed") => el = el.absolute(),
        Some("relative") => el = el.relative(),
        _ => {}
    }
    if let Some(v) = style.top { el = el.top(gpui::px(v as f32)); }
    if let Some(v) = style.right { el = el.right(gpui::px(v as f32)); }
    if let Some(v) = style.bottom { el = el.bottom(gpui::px(v as f32)); }
    if let Some(v) = style.left { el = el.left(gpui::px(v as f32)); }
    if let Some(ratio) = style.aspect_ratio {
        if ratio > 0.0 && ratio.is_finite() {
            el = el.aspect_ratio(ratio as f32);
        }
    }
    if let Some(background) = style.resolved_background() {
        el = el.bg(background);
    }
    if let Some(ref color) = style.color {
        if let Some(color) = parse_color_rgba(color) {
            el = el.text_color(color);
        }
    }
    if let Some(size) = style.font_size {
        el = el.text_size(gpui::px(size as f32));
    }
    if let Some(ref family) = style.font_family {
        el = el.font_family(family.clone());
    }
    if let Some(ref weight) = style.font_weight {
        el = el.font_weight(parse_font_weight(weight));
    }
    match style.text_align.as_deref() {
        Some("center") => el = el.text_center(),
        Some("right") => el = el.text_right(),
        Some("left") | Some("start") => el = el.text_left(),
        _ => {}
    }
    match style.white_space.as_deref() {
        Some("nowrap") => el = el.whitespace_nowrap(),
        Some("normal") => el = el.whitespace_normal(),
        _ => {}
    }
    match style.text_overflow.as_deref() {
        Some("ellipsis") => el = el.text_ellipsis(),
        Some("ellipsis-start") => el = el.text_ellipsis_start(),
        _ => {}
    }
    if let Some(clamp) = style.line_clamp {
        if clamp >= 1.0 {
            el = el.line_clamp(clamp as usize);
        }
    }
    match style.text_decoration.as_deref() {
        Some("underline") => el = el.underline(),
        Some("line-through") => el = el.line_through(),
        Some("none") => el = el.text_decoration_none(),
        _ => {}
    }
    if let Some(line_height) = style.line_height {
        if line_height > 0.0 {
            el = el.line_height(gpui::px(line_height as f32));
        }
    }
    if let Some(radius) = style.border_radius {
        el = el.rounded(gpui::px(radius as f32));
    }
    if let Some(radius) = style.border_top_left_radius {
        el = el.rounded_tl(gpui::px(radius as f32));
    }
    if let Some(radius) = style.border_top_right_radius {
        el = el.rounded_tr(gpui::px(radius as f32));
    }
    if let Some(radius) = style.border_bottom_left_radius {
        el = el.rounded_bl(gpui::px(radius as f32));
    }
    if let Some(radius) = style.border_bottom_right_radius {
        el = el.rounded_br(gpui::px(radius as f32));
    }
    if let Some(width) = style.border_width {
        el = el.border(gpui::px(width.max(0.0) as f32));
    }
    if let Some(width) = style.border_top_width {
        el = el.border_t(gpui::px(width.max(0.0) as f32));
    }
    if let Some(width) = style.border_right_width {
        el = el.border_r(gpui::px(width.max(0.0) as f32));
    }
    if let Some(width) = style.border_bottom_width {
        el = el.border_b(gpui::px(width.max(0.0) as f32));
    }
    if let Some(width) = style.border_left_width {
        el = el.border_l(gpui::px(width.max(0.0) as f32));
    }
    if let Some(ref color) = style.border_color {
        if let Some(color) = parse_color_rgba(color) {
            el = el.border_color(color);
        }
    }
    match style.border_style.as_deref() {
        Some("dashed") => el = el.border_dashed(),
        Some("solid") => el.style().border_style = Some(gpui::BorderStyle::Solid),
        _ => {}
    }
    if let Some(ref shadows) = style.box_shadow {
        let shadows: Vec<gpui::BoxShadow> = shadows
            .as_slice()
            .iter()
            .filter_map(|shadow| {
                let color = parse_color_rgba(&shadow.color)?;
                let built = gpui::BoxShadow::new(
                    gpui::px(shadow.offset_x as f32),
                    gpui::px(shadow.offset_y as f32),
                    color.into(),
                )
                .blur_radius(gpui::px(shadow.blur_radius.max(0.0) as f32))
                .spread_radius(gpui::px(shadow.spread_radius as f32));
                Some(if shadow.inset { built.inset() } else { built })
            })
            .collect();
        if !shadows.is_empty() {
            el = el.shadow(shadows);
        }
    }
    if style.visibility.as_deref() == Some("hidden") {
        el = el.invisible();
    }
    if let Some(opacity) = style.opacity {
        el = el.opacity(opacity.clamp(0.0, 1.0) as f32);
    }
    if let Some(cursor) = style.cursor.as_deref().and_then(parse_cursor) {
        el = el.cursor(cursor);
    }
    let resolved_x = style.overflow_x.as_deref().or(style.overflow.as_deref());
    let resolved_y = style.overflow_y.as_deref().or(style.overflow.as_deref());
    if resolved_x == Some("hidden") && resolved_y == Some("hidden") {
        el = el.overflow_hidden();
    } else if resolved_x == Some("hidden") {
        el = el.overflow_x_hidden();
    } else if resolved_y == Some("hidden") {
        el = el.overflow_y_hidden();
    }
    el
}
