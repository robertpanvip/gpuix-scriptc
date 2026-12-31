// @ts-nocheck
import { isThenable, onSupersede } from "./core/async.ts";
import { CONFIG_CHILDREN_FORBIDDEN } from "./core/constants.ts";
import { cleanup, getOwner } from "./core/owner.ts";

// `from` — a push source (callback subscription, Observable, AsyncIterable)
// as an AsyncIterable a computation can return or `for await` over:
//   const value = createMemo(() => from(source));
// A subscription keeps the latest value: values that arrive between pulls
// coalesce. An AsyncIterable streams through unchanged. Either way the source
// opens when the result is iterated and closes on return(), on supersede (the
// owning computation re-runs) and on owner disposal, whichever comes first.
function toSubscribe(e: unknown) {
  if (typeof e === "function") return e;
  // TC39 / RxJS interop: `Symbol.observable` (or "@@observable") returns the observable.
  // Read per call, not at module scope, so the module stays side-effect free.
  const n: unknown = Symbol.observable;
  const r: unknown = (n && e?.[n]) ?? e?.["@@observable"];
  const t: unknown = typeof r === "function" ? r.call(e) : e;
  if (t && typeof t.subscribe === "function") return (e: unknown, n: unknown, r: unknown) => t.subscribe({
    next: e,
    error: n,
    complete: r
  });
  return null;
}
const DONE: unknown = {
  value: undefined,
  done: true
};

/**
 * Ties an iterator's `finish` to the computation iterating it. Solid reaches
 * an iterator's return() only when the compute returns the iterable directly.
 * Inside an async generator the generator's own return() is queued behind its
 * pending `await`, and owner cleanups wait for the replacing pass to commit,
 * so close on supersede, with owner disposal as the backstop. No owner (an
 * async compute iterating it after its first `await`, or plain iteration):
 * no registration and no diagnostic, so only return() closes it. Scopes that
 * forbid cleanups rely on supersede and return().
 */
function bindToOwner(e: unknown) {
  const n: unknown = getOwner();
  if (!n) return;
  onSupersede(e);
  if (!(n.l & CONFIG_CHILDREN_FORBIDDEN)) cleanup(e);
}

/**
 * An AsyncIterable as a stream bound to the iterating computation: every
 * value passes through (no coalescing). `finish` calls the inner return()
 * once and settles pending pulls as done, so a `for await` over it exits as
 * soon as the computation re-runs — even when the inner iterator is an async
 * generator whose own return() the language queues behind its pending
 * `await`.
 */
function wrapIterable(e: unknown) {
  return {
    [Symbol.asyncIterator]() {
      const n: unknown = e[Symbol.asyncIterator]();
      let r: unknown = false;
      const t: unknown = new Set();
      const finish: unknown = () => {
        if (r) return DONE;
        r = true;
        for (const e: unknown of t) e(DONE);
        t.clear();
        try {
          const e: unknown = n.return?.();
          if (isThenable(e)) e.then(undefined, () => {});
        } catch {}
        return DONE;
      };
      bindToOwner(finish);
      return {
        next(...e) {
          if (r) return Promise.resolve(DONE);
          const o: unknown = n.next(...e);
          // A bare result (the producer's buffered fast path) passes through.
          if (!isThenable(o)) return o;
          return new Promise((e: unknown, n: unknown) => {
            t.add(e);
            o.then((n: unknown) => t.delete(e) && e(n), (r: unknown) => t.delete(e) && n(r));
          });
        },
        return() {
          return Promise.resolve(finish());
        }
      };
    }
  };
}
const toCleanup: unknown = (e: unknown) => typeof e === "function" ? e : e && typeof e.unsubscribe === "function" ? () => e.unsubscribe() : () => {};

/**
 * Converts a callback subscription, an Observable or an AsyncIterable into an
 * AsyncIterable for a Solid computation. A subscription keeps only the latest
 * value, and a value the source emits during `subscribe` is served without a
 * loading frame; an AsyncIterable streams every value through.
 *
 * The source closes on supersede — the owning computation re-running — and
 * on owner disposal. Inside an async generator memo that holds for a
 * `for await` that starts before the first `await`; one that starts after it
 * has no owner to bind to, so its source closes only when the loop ends.
 * Prefer returning `from(...)` from its own memo, with awaited inputs read
 * from upstream memos and transforms done in a downstream memo.
 *
 * Iterate the result with `for await` or return it from a computation: its
 * `next()` returns an already-buffered value as a bare result, not a promise.
 *
 * @example
 * ```ts
 * const position = createMemo(() =>
 *   from<Position>((next, error) => {
 *     const id = navigator.geolocation.watchPosition(next, error);
 *     return () => navigator.geolocation.clearWatch(id);
 *   })
 * );
 * const ticks = createMemo(() => from(interval$(rate())));
 * ```
 */
function from(e: unknown) {
  const n: unknown = toSubscribe(e);
  if (!n) {
    if (e && typeof e[Symbol.asyncIterator] === "function") return wrapIterable(e);
    throw new TypeError("from(): expected a subscribe function, an Observable or an AsyncIterable");
  }
  return {
    [Symbol.asyncIterator]() {
      let e: unknown;
      let r: unknown = false;
      let t: unknown = false;
      let o: unknown = false;
      let u: unknown;
      let f: unknown = null;
      let l: unknown = null;
      let s: unknown = false;
      let i: unknown = false;
      const close: unknown = () => {
        if (s) return;
        s = true;
        t = true;
        const e: unknown = l;
        l = null;
        // A throwing unsubscribe must not escape: at supersede this runs
        // inside flush(), ahead of the replacing pass (the returned-iterator
        // path swallows it the same way).
        try {
          e?.();
        } catch {}
      };
      const settle: unknown = () => {
        if (!f) return;
        const n: unknown = f;
        if (r) {
          f = null;
          r = false;
          n.resolve({
            value: e,
            done: false
          });
        } else if (o) {
          f = null;
          o = false;
          n.reject(u);
        } else if (t) {
          f = null;
          n.resolve({
            value: undefined,
            done: true
          });
        }
      };
      const c: unknown = n((n: unknown) => {
        if (t) return;
        e = n;
        r = true;
        if (f && !i) {
          i = true;
          queueMicrotask(() => {
            i = false;
            settle();
          });
        }
      }, (e: unknown) => {
        if (t) return;
        o = true;
        u = e;
        t = true;
        settle();
        close();
      }, () => {
        if (t) return;
        t = true;
        settle();
        close();
      });
      l = toCleanup(c);
      // Completed or errored during subscribe: release what it just returned.
      if (s) {
        const e: unknown = l;
        l = null;
        try {
          e();
        } catch {}
      }
      // Idempotent: return(), supersede and disposal may all reach it.
      const finish: unknown = () => {
        close();
        r = false;
        if (f) {
          const e: unknown = f;
          f = null;
          e.resolve(DONE);
        }
        return DONE;
      };
      bindToOwner(finish);
      return {
        next() {
          // A buffered value is returned as a bare result, not a promise: the
          // iterator consumer lands it in the same pass, so a source that
          // emits during subscribe (BehaviorSubject-style) shows its value
          // with no loading frame. `for await` accepts either form.
          if (r) {
            r = false;
            return {
              value: e,
              done: false
            };
          }
          if (o) {
            o = false;
            return Promise.reject(u);
          }
          if (t) return Promise.resolve({
            value: undefined,
            done: true
          });
          return new Promise((e: unknown, n: unknown) => {
            f = {
              resolve: e,
              reject: n
            };
          });
        },
        return() {
          return Promise.resolve(finish());
        }
      };
    }
  };
}
export { from };
