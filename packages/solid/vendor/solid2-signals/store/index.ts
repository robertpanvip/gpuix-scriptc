// @ts-nocheck
import { $STORE } from "./types.ts";
export { $PROXY, $RECORD, $TARGET, $TRACK, isWrappable, markRaw } from "./types.ts";
import { makeStore, isStoreProxy, storeDeep, reconcileStore, storeSnapshot } from "./store.ts";
import { makeProjection, makeDerivedStore } from "./projection.ts";
import { makeOptimisticStore } from "./optimistic.ts";
import "../core/verdict.ts";
import "../core/core.ts";
import "../core/scheduler.ts";
import "../core/effect.ts";
import "../core/guesses.ts";

/** True when `proxy` is a SHALLOW store (children served verbatim, slots
 * replaced by reference — #2932). */
function storeIsShallow(e: unknown) {
  return isStoreProxy(e) && e[$STORE].s === true;
}

/** True when `proxy` belongs to a projection family (S3). */
function storeHasFamily(e: unknown) {
  return isStoreProxy(e) && e[$STORE].rr != null;
}

/** True when `proxy` belongs to an OPTIMISTIC family (S4). */
function storeHasOptimisticFamily(e: unknown) {
  return isStoreProxy(e) && !!e[$STORE].rr?.opt;
}
function createOptimisticStore(e: unknown, r: unknown, t: unknown) {
  return makeOptimisticStore(e, r, t);
}
function createProjection(e: unknown, r: unknown, t: unknown) {
  return makeProjection(e, r, t);
}
function createStore(e: unknown, r: unknown, t: unknown) {
  if (typeof e === "function") {
    return makeDerivedStore(e, r, t);
  }
  return makeStore(e, r?.shallow);
}

// One key function per name: the optimizer's code for the merge depends on
// its shape, which a collection reclaims once no function of it is alive.
const keyFns: unknown = new Map();
const named: unknown = (e: unknown) => {
  let r: unknown = keyFns.get(e);
  if (r === undefined) keyFns.set(e, r = Object.assign((r: unknown) => r?.[e], {
    k: e
  }));
  return r;
};

/**
 * A setter transform that reconciles `value` into the store by key
 * (`"id"` by default; `null` positional), preserving store identity for
 * surviving rows. It mutates the given state in place and returns nothing.
 */
function reconcile(e: unknown, r: unknown = "id") {
  return (t: unknown) => {
    if (isStoreProxy(t)) {
      const o: unknown = r;
      reconcileStore(t, e, o === null ? null : typeof o === "string" ? named(o) : o, 2);
      return;
    }
    if (t == null) throw new Error("");
    throw new Error("");
  };
}

/** Non-tracking snapshot of a store's current value (source identity for
 * unmodified subtrees). */
function snapshot(e: unknown) {
  return isStoreProxy(e) ? storeSnapshot(e) : e;
}

/** Tracking snapshot: subscribes to every reachable record. */
function deep(e: unknown) {
  return isStoreProxy(e) ? storeDeep(e) : e;
}
export { createOptimisticStore, createProjection, createStore, deep, reconcile, snapshot, storeHasFamily, storeHasOptimisticFamily, storeIsShallow };
