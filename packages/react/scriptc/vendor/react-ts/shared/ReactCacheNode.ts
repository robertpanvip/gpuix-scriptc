import type { Thenable } from "./ReactTypes";
export const UNTERMINATED = 0;
export const TERMINATED = 1;
export const ERRORED = 2;
export type CacheRoot = WeakMap<Object, CacheNode>;
export type CacheNode = {
  s: 0 | 1 | 2;
  v: unknown;
  o: null | WeakMap<Object, CacheNode>;
  p: null | Map<unknown, CacheNode>;
  u: unknown;
};
function createCacheNode(): CacheNode {
  return {
    s: UNTERMINATED,
    v: undefined,
    o: null,
    p: null,
    u: null
  };
}
function isObjectKey(arg: unknown): boolean {
  return typeof arg === "function" || typeof arg === "object" && arg !== null;
}
export function findCacheEntry(storage: CacheRoot, fn: Function, args: ReadonlyArray<unknown>): CacheNode | void {
  let node = storage.get(fn);
  for (let i = 0; node !== undefined && i < args.length; i++) {
    const arg = args[i];
    if (isObjectKey(arg)) {
      const children = node.o;
      node = children === null ? undefined : children.get(arg as Object);
    } else {
      const children = node.p;
      node = children === null ? undefined : children.get(arg);
    }
  }
  return node !== undefined && node.s !== UNTERMINATED ? node : undefined;
}
export function getCacheNode(storage: CacheRoot, fn: Function, args: ReadonlyArray<unknown>): CacheNode {
  const root = storage.get(fn);
  let node: CacheNode;
  if (root === undefined) {
    node = createCacheNode();
    storage.set(fn, node);
  } else {
    node = root;
  }
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    let child: CacheNode;
    if (isObjectKey(arg)) {
      const existing = node.o;
      if (existing !== null) {
        const found = existing.get(arg as Object);
        if (found === undefined) {
          child = createCacheNode();
          existing.set(arg as Object, child);
        } else {
          child = found;
        }
      } else {
        const created: WeakMap<Object, CacheNode> = new WeakMap();
        node.o = created;
        child = createCacheNode();
        created.set(arg as Object, child);
      }
    } else {
      const existing = node.p;
      if (existing !== null) {
        const found = existing.get(arg);
        if (found === undefined) {
          child = createCacheNode();
          existing.set(arg, child);
        } else {
          child = found;
        }
      } else {
        const created: Map<unknown, CacheNode> = new Map();
        node.p = created;
        child = createCacheNode();
        created.set(arg, child);
      }
    }
    node = child;
  }
  return node;
}
export function readCacheEntry(node: CacheNode): unknown {
  if (node.s === ERRORED) {
    throw node.v;
  }
  return node.v;
}
export function cacheValue(node: CacheNode, value: unknown): unknown {
  node.s = TERMINATED;
  node.v = value;
  return value;
}
export function cacheError(node: CacheNode, error: unknown): void {
  node.s = ERRORED;
  node.v = error;
  if (error !== null && (typeof error === "object" || typeof error === "function") && typeof (error as Record<string | symbol, unknown>).then === "function") {
    const expire = () => {
      if (node.s === ERRORED && node.v === error) {
        node.s = UNTERMINATED;
        node.v = undefined;
      }
    };
    const thenable: Thenable<unknown> = error as Thenable<unknown>;
    (thenable as { then: (...args: Array<unknown>) => unknown }).then(expire, expire);
  }
}