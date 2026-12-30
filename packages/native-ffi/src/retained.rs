//! Retained element tree driven by the PAN mutation-batch protocol.
//!
//! Matches `packages/native/src/renderer.rs::apply_batch_to_tree` opcodes so the
//! static FFI backend consumes the exact batches emitted by `@ts-pan/react`
//! (`ReactFiberConfig.ts` -> `MutationRenderer`). Styles are kept as raw JSON
//! values and interpreted by the GPUI view when building a frame.

use std::collections::HashMap;

use serde_json::Value;

#[derive(Clone, Debug)]
pub struct Element {
    pub id: u64,
    pub element_type: String,
    pub style: Option<Value>,
    pub content: Option<String>,
    pub children: Vec<u64>,
    pub parent: Option<u64>,
    pub events: Vec<String>,
    pub custom_props: HashMap<String, Value>,
    pub auto_focus: bool,
}

impl Element {
    fn new(id: u64, element_type: String) -> Self {
        let auto_focus = matches!(element_type.as_str(), "input" | "textarea");
        Self {
            id,
            element_type,
            style: None,
            content: None,
            children: Vec::new(),
            parent: None,
            events: Vec::new(),
            custom_props: HashMap::new(),
            auto_focus,
        }
    }
}

#[derive(Default)]
pub struct RetainedTree {
    pub elements: HashMap<u64, Element>,
    pub root: Option<u64>,
    pub keyboard_focus_dim: bool,
    pub revision: u64,
}

fn as_id(v: &Value) -> Option<u64> {
    let n = v.as_f64()?;
    if !n.is_finite() || n < 0.0 || n.fract() != 0.0 {
        return None;
    }
    Some(n as u64)
}

fn as_str(v: &Value) -> Option<&str> {
    v.as_str()
}

fn as_bool(v: &Value) -> bool {
    v.as_bool().unwrap_or(false)
}

impl RetainedTree {
    pub fn new() -> Self {
        Self::default()
    }

    /// Apply one JSON array of mutation tuples, returning destroyed element IDs.
    pub fn apply_batch(&mut self, bytes: &[u8]) -> Result<Vec<u32>, String> {
        let ops: Vec<Value> =
            serde_json::from_slice(bytes).map_err(|e| format!("Failed to parse batch: {e}"))?;
        let mut destroyed = Vec::new();
        for op in &ops {
            let tuple = op
                .as_array()
                .ok_or_else(|| "Batch op is not an array".to_string())?;
            let name = tuple
                .first()
                .and_then(as_str)
                .ok_or_else(|| "Batch op missing name".to_string())?;
            let arg = |i: usize| tuple.get(i).cloned().unwrap_or(Value::Null);
            match name {
                "createElement" => {
                    let id = as_id(&arg(1)).ok_or("createElement missing id")?;
                    let kind = as_str(&arg(2))
                        .ok_or("createElement missing element type")?
                        .to_string();
                    self.elements.insert(id, Element::new(id, kind));
                }
                "destroyElement" => {
                    let id = as_id(&arg(1)).ok_or("destroyElement missing id")?;
                    destroyed.extend(self.destroy_subtree(id));
                }
                "appendChild" => {
                    let parent = as_id(&arg(1)).ok_or("appendChild missing parent id")?;
                    let child = as_id(&arg(2)).ok_or("appendChild missing child id")?;
                    self.detach(child);
                    if let Some(elem) = self.elements.get_mut(&child) {
                        elem.parent = Some(parent);
                    }
                    if let Some(parent_elem) = self.elements.get_mut(&parent) {
                        if !parent_elem.children.contains(&child) {
                            parent_elem.children.push(child);
                        }
                    }
                }
                "insertBefore" => {
                    let parent = as_id(&arg(1)).ok_or("insertBefore missing parent id")?;
                    let child = as_id(&arg(2)).ok_or("insertBefore missing child id")?;
                    let before = as_id(&arg(3)).ok_or("insertBefore missing before id")?;
                    self.detach(child);
                    if let Some(elem) = self.elements.get_mut(&child) {
                        elem.parent = Some(parent);
                    }
                    if let Some(parent_elem) = self.elements.get_mut(&parent) {
                        let pos = parent_elem
                            .children
                            .iter()
                            .position(|&c| c == before)
                            .unwrap_or(parent_elem.children.len());
                        parent_elem.children.insert(pos, child);
                    }
                }
                "setStyle" => {
                    let id = as_id(&arg(1)).ok_or("setStyle missing id")?;
                    if let Some(elem) = self.elements.get_mut(&id) {
                        elem.style = Some(arg(2));
                    }
                }
                "setText" => {
                    let id = as_id(&arg(1)).ok_or("setText missing id")?;
                    let content = as_str(&arg(2))
                        .ok_or("setText missing content")?
                        .to_string();
                    if let Some(elem) = self.elements.get_mut(&id) {
                        elem.content = Some(content);
                    }
                }
                "setEventListener" => {
                    let id = as_id(&arg(1)).ok_or("setEventListener missing id")?;
                    let event = as_str(&arg(2))
                        .ok_or("setEventListener missing event type")?
                        .to_string();
                    let has = as_bool(&arg(3));
                    if let Some(elem) = self.elements.get_mut(&id) {
                        if has {
                            if !elem.events.contains(&event) {
                                elem.events.push(event);
                            }
                        } else {
                            elem.events.retain(|e| e != &event);
                        }
                    }
                }
                "setRoot" => {
                    self.root = as_id(&arg(1));
                }
                "setKeyboardFocusDim" => {
                    self.keyboard_focus_dim = as_bool(&arg(1));
                }
                "setCustomProp" => {
                    let id = as_id(&arg(1)).ok_or("setCustomProp missing id")?;
                    let key = as_str(&arg(2))
                        .ok_or("setCustomProp missing key")?
                        .to_string();
                    if let Some(elem) = self.elements.get_mut(&id) {
                        elem.custom_props.insert(key, arg(3));
                        if elem.custom_props.contains_key("tabIndex") {
                            elem.auto_focus = true;
                        }
                    }
                }
                other => return Err(format!("unknown operation: {other}")),
            }
        }
        if !ops.is_empty() {
            self.revision += 1;
        }
        Ok(destroyed)
    }

    fn detach(&mut self, child: u64) {
        if let Some(elem) = self.elements.get(&child) {
            if let Some(parent) = elem.parent {
                if let Some(parent_elem) = self.elements.get_mut(&parent) {
                    parent_elem.children.retain(|&c| c != child);
                }
            }
        }
        if let Some(elem) = self.elements.get_mut(&child) {
            elem.parent = None;
        }
    }

    fn destroy_subtree(&mut self, id: u64) -> Vec<u32> {
        self.detach(id);
        let child_ids = self
            .elements
            .remove(&id)
            .map(|e| e.children)
            .unwrap_or_default();
        if self.root == Some(id) {
            self.root = None;
        }
        let mut out = vec![id as u32];
        for child in child_ids {
            out.extend(self.destroy_subtree(child));
        }
        out
    }

    /// Snapshot of the renderable tree (deep-cloned so GPUI's frame thread never
    /// holds a lock on the tree while building elements).
    pub fn snapshot(&self) -> TreeSnapshot {
        let root = self.root;
        let mut nodes = Vec::new();
        if let Some(root_id) = root {
            fn walk(
                id: u64,
                tree: &RetainedTree,
                out: &mut Vec<NodeSnapshot>,
                depth: usize,
            ) {
                if depth > 256 {
                    return;
                }
                let Some(elem) = tree.elements.get(&id) else {
                    return;
                };
                let children = elem
                    .children
                    .iter()
                    .copied()
                    .filter(|c| tree.elements.contains_key(c))
                    .collect();
                out.push(NodeSnapshot {
                    id: elem.id,
                    element_type: elem.element_type.clone(),
                    style: elem.style.clone(),
                    content: elem.content.clone(),
                    events: elem.events.clone(),
                    custom_props: elem.custom_props.clone(),
                    auto_focus: elem.auto_focus,
                    parent: elem.parent,
                    children,
                });
                for child in elem.children.iter().copied() {
                    walk(child, tree, out, depth + 1);
                }
            }
            walk(root_id, self, &mut nodes, 0);
        }
        TreeSnapshot {
            root,
            nodes,
            revision: self.revision,
        }
    }
}

#[derive(Clone, Debug)]
pub struct NodeSnapshot {
    pub id: u64,
    pub element_type: String,
    pub style: Option<Value>,
    pub content: Option<String>,
    pub events: Vec<String>,
    pub custom_props: HashMap<String, Value>,
    /// Autofocus request carried over from `Element` (input/textarea).
    pub auto_focus: bool,
    #[allow(dead_code)]
    pub parent: Option<u64>,
    pub children: Vec<u64>,
}

#[derive(Clone, Debug)]
pub struct TreeSnapshot {
    pub root: Option<u64>,
    pub nodes: Vec<NodeSnapshot>,
    #[allow(dead_code)]
    pub revision: u64,
}

impl TreeSnapshot {
    pub fn get(&self, id: u64) -> Option<&NodeSnapshot> {
        self.nodes.iter().find(|n| n.id == id)
    }
}
