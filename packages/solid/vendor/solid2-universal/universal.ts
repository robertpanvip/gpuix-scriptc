// @ts-nocheck
import { dynLen, dynGet } from "../solid2-signals/dyn.ts";
import { createComponent, merge, createRoot, flush, flatten, untrack, runRefCallback, getOwner, createMemo, createRenderEffect, $PROXY } from '../solid2-core/solid.ts';
import { hasStaticKeys, viewOf, OmitView, sourceHas, SOURCE_OMIT, sourceGet, resolvedTable, SOURCE_MEMO, sourceKeys, SOURCE_PROXY, SOURCE_PLAIN } from '../solid2-core/internal.ts';
const transparentOptions: unknown = {
  transparent: true,
  sync: true
};
const syncOptions: unknown = {
  sync: true
};
const effect: unknown = (fn: unknown, effectFn: unknown, options: unknown) => createRenderEffect(fn, effectFn, options ? {
  sync: true,
  ...options,
  transparent: !options.scope
} : transparentOptions);
const memo: unknown = (fn: unknown) => getOwner() ? createMemo(() => fn(), syncOptions) : fn;
const named: unknown = (options: unknown, fallback: unknown) => options;
const INNER_OWNED: unknown = {};
function createRenderer({
  createElement,
  createTextNode,
  createSentinel = () => createTextNode(""),
  isTextNode,
  replaceText,
  insertNode,
  removeNode,
  cleanupNodes,
  setProperty,
  getParentNode,
  getFirstChild,
  getNextSibling
}) {
  function insert(parent: unknown, accessor: unknown, marker: unknown, initial: unknown, options: unknown) {
    const onUpdate: unknown = options && options.onUpdate;
    let effectOptions: unknown = options;
    if (onUpdate) {
      const {
        onUpdate,
        ...rest
      } = options;
      effectOptions = rest;
    }
    effectOptions = named(effectOptions);
    const multi: unknown = marker !== undefined;
    if (multi && !initial) initial = [];
    if (typeof accessor !== "function") {
      accessor = normalize(accessor, multi, true);
      if (typeof accessor !== "function") {
        insertExpression(parent, accessor, initial, marker);
        onUpdate && onUpdate(accessor);
        return;
      }
    }
    if (multi && initial.length === 0) {
      const sentinel: unknown = createSentinel();
      insertNode(parent, sentinel, marker === null ? undefined : marker);
      initial = [sentinel];
    }
    let current: unknown = initial;
    let ran: unknown = false;
    effect(() => {
      const value: unknown = normalize(accessor(), multi, true);
      const again: unknown = ran;
      ran = true;
      if (typeof value !== "function") return value;
      effect(() => normalize(value, multi), (inner: unknown) => {
        insertExpression(parent, inner, current, marker);
        current = inner;
        onUpdate && onUpdate(current);
      }, again && !(options && options.schedule) ? {
        ...effectOptions,
        schedule: true
      } : effectOptions);
      return INNER_OWNED;
    }, (value: unknown) => {
      if (value === INNER_OWNED) return;
      insertExpression(parent, value, current, marker);
      current = value;
      onUpdate && onUpdate(current);
    }, effectOptions);
  }
  function insertExpression(parent: unknown, value: unknown, current: unknown, marker: unknown) {
    if (value === current) return;
    const t: unknown = typeof value,
      multi: unknown = marker !== undefined;
    if (t === "string" || t === "number") {
      if (t === "number") value = value.toString();
      const tc: unknown = typeof current;
      if (tc === "string" || tc === "number") {
        replaceText(getFirstChild(parent), value);
      } else {
        cleanChildren(parent, current, marker, createTextNode(value));
      }
    } else if (value == null) {
      cleanChildren(parent, current, marker);
    } else if (Array.isArray(value)) {
      if (value.length === 0) {
        cleanChildren(parent, current, marker);
      } else {
        if (Array.isArray(current)) {
          if (current.length === 0) {
            appendNodes(parent, value, marker);
          } else reconcileArrays(parent, current, value);
        } else if (current == null) {
          appendNodes(parent, value);
        } else {
          reconcileArrays(parent, multi && current || [getFirstChild(parent)], value);
        }
      }
    } else {
      if (Array.isArray(current)) {
        cleanChildren(parent, current, multi ? marker : null, value);
      } else if (current == null || !getFirstChild(parent)) {
        insertNode(parent, value);
      } else replaceNode(parent, value, getFirstChild(parent));
    }
  }
  function normalize(value: unknown, multi: unknown, doNotUnwrap: unknown) {
    value = flatten(value, {
      skipNonRendered: true,
      doNotUnwrap
    });
    if (doNotUnwrap && typeof value === "function") return value;
    if (multi && (value == null || Array.isArray(value) && !value.length)) return [createSentinel()];
    if (multi && !Array.isArray(value)) value = [value];
    if (Array.isArray(value)) {
      for (let i: unknown = 0, len: unknown = value.length; i < len; i++) {
        const item: unknown = value[i],
          t: unknown = typeof item;
        if (t === "string" || t === "number") value[i] = createTextNode("" + item);
      }
    }
    return value;
  }
  function reconcileArrays(parentNode: unknown, a: unknown, b: unknown) {
    let bLength: unknown = b.length,
      aEnd: unknown = a.length,
      bEnd: unknown = bLength,
      aStart: unknown = 0,
      bStart: unknown = 0,
      after: unknown = getNextSibling(a[aEnd - 1]),
      map: unknown = null;
    const isLive: unknown = (n: unknown) => n && getParentNode(n) === parentNode;
    while (aStart < aEnd || bStart < bEnd) {
      if (a[aStart] === b[bStart] && isLive(a[aStart])) {
        aStart++;
        bStart++;
        continue;
      }
      while (a[aEnd - 1] === b[bEnd - 1] && isLive(a[aEnd - 1])) {
        aEnd--;
        bEnd--;
      }
      if (aEnd === aStart) {
        const node: unknown = bEnd < bLength ? bStart ? getNextSibling(b[bStart - 1]) : b[bEnd - bStart] : after;
        while (bStart < bEnd) insertNode(parentNode, b[bStart++], node);
      } else if (bEnd === bStart) {
        while (aStart < aEnd) {
          if (!map || !map.has(a[aStart])) removeNode(parentNode, a[aStart]);
          aStart++;
        }
      } else if (a[aStart] === b[bEnd - 1] && b[bStart] === a[aEnd - 1]) {
        const anchor: unknown = a[aStart];
        do {
          insertNode(parentNode, a[--aEnd], anchor);
          bStart++;
          if (aStart >= aEnd - 1 || bStart >= bEnd) break;
        } while (a[aStart] === b[bEnd - 1] && b[bStart] === a[aEnd - 1]);
      } else {
        if (!map) {
          map = new Map();
          let i: unknown = bStart;
          while (i < bEnd) map.set(b[i], i++);
        }
        const index: unknown = map.get(a[aStart]);
        if (index != null) {
          if (bStart < index && index < bEnd) {
            let i: unknown = aStart,
              sequence: unknown = 1,
              t: unknown;
            while (++i < aEnd && i < bEnd) {
              if ((t = map.get(a[i])) == null || t !== index + sequence) break;
              sequence++;
            }
            if (sequence > index - bStart) {
              const node: unknown = a[aStart];
              while (bStart < index) insertNode(parentNode, b[bStart++], node);
            } else replaceNode(parentNode, b[bStart++], a[aStart++]);
          } else aStart++;
        } else removeNode(parentNode, a[aStart++]);
      }
    }
  }
  function cleanChildren(parent: unknown, current: unknown, marker: unknown, replacement: unknown) {
    if (marker === undefined) {
      let removed: unknown;
      while (removed = getFirstChild(parent)) removeNode(parent, removed);
      replacement && insertNode(parent, replacement);
      return "";
    }
    if (current.length) {
      let inserted: unknown = false;
      for (let i: unknown = current.length - 1; i >= 0; i--) {
        const el: unknown = current[i];
        if (replacement !== el) {
          const isParent: unknown = getParentNode(el) === parent;
          if (replacement && !inserted && !i) isParent ? replaceNode(parent, replacement, el) : insertNode(parent, replacement, marker);else isParent && removeNode(parent, el);
        } else inserted = true;
      }
    } else if (replacement) insertNode(parent, replacement, marker);
  }
  function appendNodes(parent: unknown, array: unknown, marker: unknown) {
    for (let i: unknown = 0, len: unknown = array.length; i < len; i++) insertNode(parent, array[i], marker);
  }
  function replaceNode(parent: unknown, newNode: unknown, oldNode: unknown) {
    insertNode(parent, newNode, oldNode);
    removeNode(parent, oldNode);
  }
  function collectNodes(value: unknown, nodes: unknown) {
    if (Array.isArray(value)) {
      for (let i: unknown = 0, len: unknown = value.length; i < len; i++) collectNodes(value[i], nodes);
    } else if (value != null && typeof value !== "string" && typeof value !== "number") {
      nodes.push(value);
    }
    return nodes;
  }
  function collectMounted(parent: unknown, value: unknown) {
    const nodes: unknown = collectNodes(value, []);
    if (!nodes.length && (typeof value === "string" || typeof value === "number")) {
      const node: unknown = getFirstChild(parent);
      if (node) nodes.push(node);
    }
    return nodes;
  }
  function defaultCleanupNodes(parent: unknown, nodes: unknown) {
    for (let i: unknown = 0, len: unknown = nodes.length; i < len; i++) {
      const node: unknown = nodes[i];
      if (getParentNode(node) === parent) removeNode(parent, node);
    }
  }
  function spread(node: unknown, props: unknown, skipChildren: unknown, options: unknown) {
    const prevProps: unknown = {};
    const apply: unknown = (newProps: unknown) => {
      for (const prop: unknown in prevProps) {
        if (prop in newProps) continue;
        if (prop !== "ref") setProperty(node, prop, undefined, prevProps[prop]);
        delete prevProps[prop];
      }
      for (const prop: unknown in newProps) {
        const value: unknown = newProps[prop];
        if (value === prevProps[prop]) continue;
        if (prop === "ref") {
          (typeof value === "function" || Array.isArray(value)) && ref(() => value, node);
        } else setProperty(node, prop, value, prevProps[prop]);
        prevProps[prop] = value;
      }
    };
    const childrenOptions: unknown = () => named(options);
    if (Array.isArray(props)) {
      if (!skipChildren) insert(node, () => {
        for (let i: unknown = props.length - 1; i >= 0; i--) {
          const s: unknown = resolveSource(props[i]);
          if (s && entryHas(s, "children")) return entryGet(s, "children");
        }
      }, undefined, undefined, childrenOptions());
      effect(() => collectSources({}, props, undefined), apply, named(options));
      return prevProps;
    }
    if (!skipChildren) {
      if (typeof props !== "function" && props && hasStaticKeys(props)) {
        const desc: unknown = Object.getOwnPropertyDescriptor(props, "children");
        if (desc !== undefined) {
          if (desc.get === undefined) insert(node, desc.value, undefined, undefined, childrenOptions());else insert(node, () => props.children, undefined, undefined, childrenOptions());
        }
      } else insert(node, () => {
        const s: unknown = resolveSource(props);
        return s ? entryGet(s, "children") : undefined;
      }, undefined, undefined, childrenOptions());
    }
    effect(() => {
      const s: unknown = resolveSource(props);
      const newProps: unknown = {};
      const table: unknown = resolvedTable(s);
      if (table !== undefined) {
        for (const [prop, leaf] of table) {
          if (typeof prop !== "string" || prop === "children") continue;
          newProps[prop] = leaf[prop];
        }
        return newProps;
      }
      if (s) {
        const view: unknown = viewOf(s);
        if (view instanceof OmitView) collectProps(newProps, view, SOURCE_OMIT);else if (view !== undefined) collectSources(newProps, view.sources, view.kinds);else collectProps(newProps, s, $PROXY in s ? SOURCE_PROXY : SOURCE_PLAIN);
      }
      return newProps;
    }, apply, named(options));
    return prevProps;
  }
  function resolveSource(s: unknown) {
    return typeof s === "function" ? s() : s;
  }
  function entryHas(s: unknown, key: unknown) {
    const view: unknown = viewOf(s);
    return view instanceof OmitView ? sourceHas(view, SOURCE_OMIT, key) : key in s;
  }
  function entryGet(s: unknown, key: unknown) {
    const view: unknown = viewOf(s);
    return view instanceof OmitView ? sourceGet(view, SOURCE_OMIT, key) : s[key];
  }
  function collectSources(out: unknown, sources: unknown, kinds: unknown) {
    const resolved: unknown = [];
    const resolvedKinds: unknown = [];
    for (let i: unknown = 0; i < sources.length; i++) pushEntry(resolved, resolvedKinds, sources[i], kinds !== undefined ? kinds[i] : SOURCE_MEMO);
    for (let i: unknown = 0; i < dynLen(resolved); i++) collectProps(out, dynGet(resolved, i), dynGet(resolvedKinds, i), resolved, resolvedKinds, i + 1);
    return out;
  }
  function pushEntry(resolved: unknown, kinds: unknown, s: unknown, kind: unknown) {
    if (kind !== SOURCE_MEMO) {
      resolved.push(s);
      kinds.push(kind);
      return;
    }
    s = resolveSource(s);
    if (!s) return;
    const view: unknown = viewOf(s);
    if (view instanceof OmitView) {
      resolved.push(view);
      kinds.push(SOURCE_OMIT);
    } else if (view !== undefined) {
      const f: unknown = view.sources,
        k: unknown = view.kinds;
      for (let j: unknown = 0; j < f.length; j++) pushEntry(resolved, kinds, f[j], k[j]);
    } else {
      resolved.push(s);
      kinds.push($PROXY in s ? SOURCE_PROXY : SOURCE_PLAIN);
    }
  }
  function collectProps(out: unknown, s: unknown, kind: unknown, later: unknown, laterKinds: unknown, from: unknown) {
    const keys: unknown = sourceKeys(s, kind);
    outer: for (let i: unknown = 0; i < keys.length; i++) {
      const prop: unknown = keys[i];
      if (typeof prop !== "string" || prop === "children") continue;
      if (later !== undefined) for (let j: unknown = from; j < later.length; j++) if (sourceHas(later[j], laterKinds[j], prop)) continue outer;
      out[prop] = sourceGet(s, kind, prop);
    }
    return out;
  }
  function applyRef(r: unknown, element: unknown) {
    Array.isArray(r) ? r.flat(Infinity).forEach((f: unknown) => f && f(element)) : r(element);
  }
  function ref(fn: unknown, element: unknown) {
    const resolved: unknown = untrack(fn);
    runRefCallback(() => applyRef(resolved, element));
  }
  return {
    render(code: unknown, element: unknown) {
      let disposer: unknown,
        disposed: unknown = false,
        mounted: unknown = [];
      const cleanup: unknown = cleanupNodes || defaultCleanupNodes;
      try {
        createRoot((dispose: unknown) => {
          disposer = dispose;
          const tree: unknown = code();
          const renderOptions: unknown = {
            schedule: true,
            onUpdate(value: unknown) {
              mounted = collectMounted(element, value);
            }
          };
          if (false) ;
          insert(element, () => tree, undefined, undefined, renderOptions);
        });
        flush();
      } catch (err: unknown) {
        if (disposer) disposer();
        cleanup(element, mounted);
        throw err;
      }
      return () => {
        if (disposed) return;
        disposed = true;
        disposer();
        cleanup(element, mounted);
        mounted = [];
      };
    },
    insert,
    spread,
    createElement,
    createTextNode,
    insertNode,
    setProp(node: unknown, name: unknown, value: unknown, prev: unknown) {
      setProperty(node, name, value, prev);
      return value;
    },
    mergeProps: merge,
    effect,
    memo,
    createComponent,
    applyRef,
    ref
  };
}
export { createRenderer };
