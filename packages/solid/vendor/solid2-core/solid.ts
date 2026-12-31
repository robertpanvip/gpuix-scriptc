// @ts-nocheck
import { from as from$1 } from '../solid2-signals/from.ts';
import { createMemo as createMemo$1, createSignal as createSignal$1, createRenderEffect as createRenderEffect$1, createEffect as createEffect$1, createOptimistic as createOptimistic$1, onCleanup, createReaction, createTrackedEffect, onFlush, onSettled, refresh, resolve, until } from '../solid2-signals/signals.ts';
import { flatten } from '../solid2-signals/flatten.ts';
import { getContext, setContext } from '../solid2-signals/core/context.ts';
import { peekNextChildId, getOwner, createRoot as createRoot$1, createOwner, getNextChildId, isDisposed, getObserver } from '../solid2-signals/core/owner.ts';
import { setSnapshotCapture, runWithOwner, releaseSnapshotScope, markSnapshotScope, clearSnapshots, untrack, verdict, heldRead, isEqual, runRefCallback, setWriteHook, strictReadTracked } from '../solid2-signals/core/core.ts';
import { createDeferred as createDeferred$1 } from '../solid2-signals/deferred.ts';
import { createErrorBoundary as createErrorBoundary$1, createLoadingBoundary as createLoadingBoundary$1 } from '../solid2-signals/boundaries.ts';
import { createOptimisticStore as createOptimisticStore$1, createProjection as createProjection$1, createStore as createStore$1, deep, reconcile, snapshot } from '../solid2-signals/store/index.ts';
import { createRevealOrder as createRevealOrder$1 } from '../solid2-signals/reveal.ts';
import { clock, flush, ROOT_ERROR_HOOK, enforceLoadingBoundary, isHidden, resetErrorHalt, setSwapHook } from '../solid2-signals/core/scheduler.ts';
import { forgetThrownRead } from '../solid2-signals/core/dev.ts';
import { NotReadyError, TimeoutError } from '../solid2-signals/core/error.ts';
import { mapArray, repeat } from '../solid2-signals/map.ts';
import { $PROXY, $TRACK, isWrappable, markRaw } from '../solid2-signals/store/types.ts';
import { action } from '../solid2-signals/core/action.ts';
import { affects } from '../solid2-signals/affects.ts';
import { configureClientErrors } from '../solid2-signals/core/error-hooks.ts';
import { enableExternalSource } from '../solid2-signals/core/external.ts';
import { isPending, latest } from '../solid2-signals/core/verdict.ts';
import { isStatic, merge, omit } from '../solid2-signals/store/utils.ts';
import { setReadWatch, setSignalIdentities, signalName } from '../solid2-signals/core/identities.ts';
import { storeName } from '../solid2-signals/store/edges.ts';
const LIVE_SOURCE$1: unknown = Symbol.for("solid.LiveSource");
function isLiveSource(source: unknown) {
  return source != null && !!source[LIVE_SOURCE$1];
}
function brandFrom(source: unknown, iterable: unknown) {
  const s: unknown = source;
  const observable: unknown = Symbol.observable;
  if (typeof s === "function" || typeof s?.subscribe === "function" || typeof s?.["@@observable"] === "function" || observable && typeof s?.[observable] === "function") iterable[LIVE_SOURCE$1] = true;
  return iterable;
}
function from(source: unknown) {
  if (isLiveSource(source)) return source;
  return brandFrom(source, from$1(source));
}
const IS_DEV: unknown = false;
const $DEVCOMP: unknown = Symbol(0);
let nextContextId: unknown = 0;
function createContext(defaultValue: unknown, options: unknown) {
  const id: unknown = (nextContextId as number) + 1;
  nextContextId = id;
  function provider(props: unknown) {
    const value: unknown = props.value;
    const c: unknown = createMemo$1((p: unknown) => (p || setContext(provider, value), props.children), {
      lazy: true
    });
    return createMemo$1((p: unknown) => (p || setContext(provider, value), flatten(c())), {
      lazy: true,
      sync: true
    });
  }
  provider.id = id;
  provider.defaultValue = defaultValue;
  return provider;
}
function useContext(context: unknown) {
  return getContext(context);
}
function children(fn: unknown) {
  const c: unknown = createMemo$1(fn, {
    lazy: true
  });
  const memo: unknown = createMemo$1(() => flatten(c()), {
    lazy: true,
    sync: true
  });
  memo.toArray = () => {
    const v: unknown = memo();
    return Array.isArray(v) ? v : v != null ? [v] : [];
  };
  return memo;
}
function createShadowDraft(realDraft: unknown, shallow: unknown) {
  const shadow: unknown = shallow ? Array.isArray(realDraft) ? realDraft.slice() : {
    ...realDraft
  } : JSON.parse(JSON.stringify(realDraft));
  let useShadow: unknown = true;
  return {
    proxy: new Proxy(shadow, {
      get(_: unknown, prop: unknown) {
        return useShadow ? shadow[prop] : realDraft[prop];
      },
      set(_: unknown, prop: unknown, value: unknown) {
        if (useShadow) {
          shadow[prop] = value;
          return true;
        }
        return Reflect.set(realDraft, prop, value);
      },
      deleteProperty(_: unknown, prop: unknown) {
        if (useShadow) {
          delete shadow[prop];
          return true;
        }
        return Reflect.deleteProperty(realDraft, prop);
      },
      has(_: unknown, prop: unknown) {
        return prop in (useShadow ? shadow : realDraft);
      },
      ownKeys() {
        return Reflect.ownKeys(useShadow ? shadow : realDraft);
      },
      getOwnPropertyDescriptor(_: unknown, prop: unknown) {
        return Object.getOwnPropertyDescriptor(useShadow ? shadow : realDraft, prop);
      }
    }),
    activate() {
      useShadow = false;
    }
  };
}
function quietAnswer(thenable: unknown) {
  let step: unknown = 0;
  return {
    [Symbol.asyncIterator]() {
      return {
        next() {
          if (step === 0) {
            step = 1;
            return syncThenable({
              done: false,
              value: undefined
            });
          }
          if (step === 1) {
            step = 2;
            return thenable.then((v: unknown) => ({
              done: false,
              value: v
            }));
          }
          return Promise.resolve({
            done: true,
            value: undefined
          });
        }
      };
    }
  };
}
function hydrateStoreFromAsyncIterable(coreFn: unknown, fn: unknown, initialValue: unknown, options: unknown) {
  const parent: unknown = getOwner();
  const expectedId: unknown = peekNextChildId(parent);
  if (!sharedConfig.has(expectedId)) return null;
  const loaded: unknown = sharedConfig.load(expectedId);
  if (!isAsyncIterable(loaded)) return null;
  const srcIt: unknown = loaded[Symbol.asyncIterator]();
  const loading: unknown = hasLoadingWindow(options);
  let isFirst: unknown = true;
  let buffered: unknown = null;
  let terminal: unknown = false;
  const fail: unknown = (e: unknown) => {
    terminal = true;
    throw e;
  };
  return coreFn((draft: unknown) => {
    if (terminal) return fn(draft);
    const {
      proxy
    } = createShadowDraft(draft, options?.shallow);
    subFetch(fn, proxy);
    const process: unknown = (res: unknown) => {
      if (res.done) {
        terminal = true;
        return {
          done: true,
          value: undefined
        };
      }
      if (isFirst) {
        isFirst = false;
        setSnapshotCapture(false);
        try {
          if (Array.isArray(res.value)) {
            for (let i: unknown = 0; i < res.value.length; i++) draft[i] = res.value[i];
            draft.length = res.value.length;
          } else {
            for (const key: unknown of Object.keys(draft)) {
              if (!(key in res.value)) delete draft[key];
            }
            Object.assign(draft, res.value);
          }
        } finally {
          setSnapshotCapture(true);
        }
      } else {
        applyPatches(draft, res.value);
      }
      return {
        done: false,
        value: undefined
      };
    };
    return {
      [Symbol.asyncIterator]() {
        return {
          next() {
            if (isFirst) {
              const r: unknown = srcIt.next();
              if (r && typeof r.then === "function") return {
                then(fn: unknown, rej: unknown) {
                  r.then((v: unknown) => {
                    let out: unknown;
                    try {
                      out = process(v);
                    } catch (e: unknown) {
                      terminal = true;
                      rej(e);
                      return;
                    }
                    fn(out);
                  }, (e: unknown) => {
                    terminal = true;
                    rej(e);
                  });
                }
              };
              if (loading) {
                return new Promise((resolvePull: unknown) => {
                  onHydrationEnd(() => resolvePull(process(r)));
                });
              }
              return syncThenable(process(r));
            }
            if (buffered) {
              const b: unknown = buffered;
              buffered = null;
              return b.then(process, fail);
            }
            let r: unknown = srcIt.next();
            if (r && typeof r.then === "function") {
              return r.then(process, fail);
            }
            return new Promise((resolvePull: unknown) => {
              onHydrationEnd(() => {
                let result: unknown = process(r);
                while (!r.done) {
                  const peek: unknown = srcIt.next();
                  if (peek && typeof peek.then === "function") {
                    buffered = peek;
                    break;
                  }
                  r = peek;
                  if (!r.done) result = process(r);
                }
                resolvePull(result);
              });
            });
          },
          return(value: unknown) {
            buffered = null;
            return forwardIteratorReturn(srcIt, value);
          }
        };
      }
    };
  }, initialValue, options);
}
function wrapStoreFn(fn: unknown, options: unknown) {
  return (draft: unknown) => readSerializedOrCompute(() => fn(draft), draft, options);
}
function hydrateStoreLikeFn(coreFn: unknown, fn: unknown, initialValue: unknown, options: unknown, ssrSource: unknown) {
  if (ssrSource === "client") {
    return withHydrationGate((hydrated: unknown) => coreFn((draft: unknown) => {
      if (!hydrated()) return UNASKED;
      return fn(draft);
    }, initialValue, options));
  }
  if (ssrSource === "hybrid") {
    const id: unknown = peekNextChildId(getOwner());
    if (!sharedConfig.has(id)) return coreFn(fn, initialValue, options);
    const initP: unknown = sharedConfig.load(id);
    let takeover: unknown;
    const detect: unknown = (draft: unknown) => {
      const r: unknown = fn(draft);
      takeover = isAsyncIterable(r);
      return r;
    };
    const [hydrated, setHydrated] = createSignal$1(false, {
      ownedWrite: true
    });
    let live: unknown = false;
    const flip: unknown = () => {
      if (!live) setHydrated(true);
    };
    let adopted: unknown = false;
    let creating: unknown = true;
    let landedOnCreate: unknown = false;
    const result: unknown = coreFn((draft: unknown) => {
      if (live) return fn(draft);
      if (takeover === false) return readSerializedOrCompute(() => fn(draft), draft, options);
      if (hydrated()) {
        live = true;
        const {
          proxy,
          activate
        } = createShadowDraft(draft, options?.shallow);
        const r: unknown = fn(proxy);
        if (isAsyncIterable(r)) return wrapFirstYield(r, activate);
        if (r != null && typeof r.then === "function") return quietAnswer(r);
        return r;
      }
      if (adopted) {
        live = true;
        return fn(draft);
      }
      subFetch(detect, draft);
      let answer: unknown;
      try {
        answer = readHydratedValue(initP, () => {}, options);
      } catch (e: unknown) {
        if (takeover) live = true;
        throw e;
      }
      if (!takeover) return answer;
      adopted = true;
      if (answer != null && typeof answer.then === "function") return adoptedAnswerStream(answer, flip, () => live = true);
      if (creating) landedOnCreate = true;else queueMicrotask(flip);
      return answer;
    }, initialValue, options);
    creating = false;
    if (landedOnCreate) flip();
    return result;
  }
  const aiResult: unknown = hydrateStoreFromAsyncIterable(coreFn, fn, initialValue, options);
  if (aiResult !== null) return aiResult;
  return coreFn(wrapStoreFn(fn, options), initialValue, options);
}
function hydrateStoreLike(coreFn: unknown, fn: unknown, initialValue: unknown, options: unknown) {
  if (noHydrationId()) return coreFn(fn, initialValue, options);
  markTopLevelSnapshotScope();
  return hydrateStoreLikeFn(coreFn, fn, initialValue, options, options?.ssrSource);
}
const NoHydrateContext: unknown = {
  id: Symbol("NoHydrateContext"),
  defaultValue: false
};
const sharedConfig: unknown = {
  hydrating: false,
  registry: undefined,
  done: false
};
function hydrationGetNextContextId() {
  const o: unknown = getOwner();
  if (!o) throw new Error(`getNextContextId cannot be used under non-hydrating context`);
  if (getContext(NoHydrateContext)) return undefined;
  return getNextChildId(o);
}
const noop: unknown = () => {};
let _hydrationEndCallbacks: unknown = null;
let _pendingBoundaries: unknown = 0;
let _hydrationDone: unknown = false;
let _snapshotRootOwner: unknown = null;
let _claimOwner: unknown = null;
let _claimRound: unknown;
function isClaiming(served: unknown) {
  for (let owner: unknown = getOwner(); owner; owner = owner._parent) if (owner === _claimOwner || owner._nc && !served) return owner === _claimOwner;
  return !_claimOwner;
}
function markTopLevelSnapshotScope() {
  if (_snapshotRootOwner) return;
  let owner: unknown = getOwner();
  if (!owner) return;
  while (owner._parent) owner = owner._parent;
  markSnapshotScope(owner);
  openLiveScope(owner);
  _snapshotRootOwner = owner;
}
function isHydrationInProgress() {
  return !_hydrationDone && (sharedConfig.hydrating || _pendingBoundaries > 0);
}
function isHydrating() {
  return sharedConfig.hydrating && (!sharedConfig.isClaiming || sharedConfig.isClaiming());
}
function isHydratable() {
  return !!getOwner() && !getContext(NoHydrateContext);
}
function onHydrationEnd(callback: unknown) {
  if (_hydrationDone || !sharedConfig.hydrating && _pendingBoundaries === 0) {
    queueMicrotask(callback);
    return;
  }
  if (!_hydrationEndCallbacks) _hydrationEndCallbacks = [];
  _hydrationEndCallbacks.push(callback);
}
function drainHydrationCallbacks() {
  if (_hydrationDone) return;
  _hydrationDone = true;
  _doneValue = true;
  clearSnapshots();
  setSnapshotCapture(false);
  flush();
  const cbs: unknown = _hydrationEndCallbacks;
  _hydrationEndCallbacks = null;
  if (cbs) for (const cb: unknown of cbs) cb();
  setTimeout(() => {
    if (!_hydrationDone) return;
    if (globalThis._$HY) globalThis._$HY.done = true;
    sharedConfig.registry?.clear();
  });
}
function checkHydrationComplete() {
  if (!_hydratingValue && _pendingBoundaries === 0) drainHydrationCallbacks();
}
let _hydratingValue: unknown = false;
let _doneValue: unknown = false;
let _createMemo: unknown;
let _createErrorBoundary: unknown;
let _createEffect: unknown;
let _createLoadingBoundary: unknown;
let _hydrateSignalLike: unknown;
let _hydrateStoreLike: unknown;
let _lazyHydrationLookup: unknown;
// it in EVERY client bundle even with zero references; the PURE-annotated
const MockPromise: unknown = {
  catch() {
    return MockPromise;
  },
  then() {
    return MockPromise;
  },
  finally() {
    return MockPromise;
  },
  all() {
    return MockPromise;
  },
  allSettled() {
    return MockPromise;
  },
  unknown() {
    return MockPromise;
  },
  race() {
    return MockPromise;
  },
  reject() {
    return MockPromise;
  },
  resolve() {
    return MockPromise;
  },
  try() {
    return MockPromise;
  },
  withResolvers() {
    return {
      promise: MockPromise,
      resolve() {},
      reject() {}
    };
  }
};
let tracing: unknown = 0;
function subFetch(fn: unknown, prev: unknown) {
  return fn(prev);
}
function syncThenable(value: unknown) {
  return {
    then(fn: unknown) {
      fn(value);
    }
  };
}
const servedPass: unknown = (write: unknown, adopt: unknown) => (x: unknown) => {
  flush();
  _hydratingValue = _snapshotRootOwner = !!adopt;
  _claimOwner = ~clock;
  if (adopt) markSnapshotScope(adopt);
  try {
    write(x);
    flush();
  } finally {
    _claimOwner = _hydratingValue = _snapshotRootOwner = null;
    if (adopt) releaseSnapshotScope(adopt);
    checkHydrationComplete();
  }
};
function readHydratedValue(initP: unknown, refresh: unknown, options: unknown) {
  refresh();
  if (initP != null && typeof initP === "object") {
    if (!hasLoadingWindow(options)) {
      if (initP.s === 2) {
        initP.then?.(undefined, noop);
        throw initP.v;
      }
      if (initP.s === 1) return isAsyncIterable(initP.v) ? {
        [Symbol.asyncIterator]: () => normalizeIterator(initP.v[Symbol.asyncIterator]())
      } : initP.v;
    }
    if (typeof initP.then === "function") return {
      then: (a: unknown, b: unknown) => initP.then(servedPass(a), servedPass(b))
    };
  }
  return initP;
}
const latchedOnce: unknown = new WeakSet();
function readSerializedOrCompute(compute: unknown, prev: unknown, options: unknown, value: unknown) {
  const o: unknown = getOwner();
  const gate: unknown = nodeGate.get(o);
  if (gate && (sharedConfig.done || gate())) return takeOver(o, gate, compute, prev);
  if (sharedConfig.done) return compute(prev);
  if (!sharedConfig.has(o.id)) {
    const result: unknown = compute(prev);
    if (options?.ssrSource !== "hybrid" && result != null && typeof result === "object" && result[LIVE_SOURCE] && result[LIVE_LOCAL] !== undefined) {
      armLiveTakeover(o);
      return result[LIVE_LOCAL];
    }
    return result;
  }
  const initP: unknown = sharedConfig.load(o.id);
  if (latchedOnce.has(o)) {
    if (options?.ssrSource !== "hybrid" && _claimOwner !== ~clock && !(initP?.s === 2 && _claimRound === clock)) {
      let p: unknown = o;
      while (p && !p._hp) p = p._parent;
      if (!p && !(sharedConfig.hydrating && isClaiming(1))) return compute(prev);
      armLiveTakeover(o);
    }
  } else {
    latchedOnce.add(o);
    if (value && initP?.then) initP.then((v: unknown) => markSnapshotScope(o, v), noop);
  }
  return readHydratedValue(initP, () => {
    const traced: unknown = subFetch(compute, prev);
    if (options?.ssrSource !== "hybrid" && traced != null && traced[LIVE_SOURCE]) armLiveTakeover(o, !hasLoadingWindow(options) && initP?.then && !initP.s);
    return traced;
  }, options);
}
function takeOver(o: unknown, gate: unknown, compute: unknown, prev: unknown) {
  const result: unknown = compute(prev);
  if (gate !== TAKEN) {
    nodeGate.set(o, TAKEN);
    if (result != null && typeof result === "object" && result[LIVE_SOURCE]) result[LIVE_RESUME_FROM] = prev;
  }
  return result;
}
const UNASKED: unknown = {
  then() {}
};
const LIVE_SOURCE: unknown = Symbol.for("solid.LiveSource");
const LIVE_RESUME_FROM: unknown = Symbol.for("solid.LiveResumeFrom");
const LIVE_LOCAL: unknown = Symbol.for("solid.LiveLocal");
const openScopes: unknown = new Set();
const liveGates: unknown = new Map();
const nodeGate: unknown = new WeakMap();
const TAKEN: unknown = () => true;
function liveScopeOf(o: unknown) {
  if (openScopes.size === 0) return null;
  let owner: unknown = o;
  while (owner) {
    if (openScopes.has(owner)) return owner;
    owner = owner._parent;
  }
  return null;
}
function armLiveTakeover(o: unknown, streaming: unknown) {
  let gate: unknown = nodeGate.get(o);
  if (!gate) {
    const scope: unknown = streaming ? null : liveScopeOf(o);
    let entry: unknown = liveGates.get(scope);
    if (!entry) {
      entry = createSignal$1(false);
      liveGates.set(scope, entry);
      if (scope === null) onHydrationEnd(() => {
        liveGates.delete(null);
        entry[1](true);
      });
    }
    gate = entry[0];
    nodeGate.set(o, gate);
  }
  gate();
}
function openLiveScope(scope: unknown) {
  openScopes.add(scope);
}
function releaseLiveScope(scope: unknown) {
  openScopes.delete(scope);
  const entry: unknown = liveGates.get(scope);
  if (!entry) return;
  liveGates.delete(scope);
  entry[1](true);
}
function hasLoadingWindow(options: unknown) {
  return options != null && typeof options === "object" && ("loadingValue" in options || options.seedLoadingValue === true);
}
function forwardIteratorReturn(it: unknown, value: unknown) {
  const returned: unknown = it.return?.(value);
  return returned && typeof returned.then === "function" ? returned : syncThenable(returned ?? {
    done: true,
    value
  });
}
function pullStep(it: unknown) {
  try {
    return it.next();
  } catch (e: unknown) {
    const rejected: unknown = Promise.reject(e);
    rejected.catch(noop);
    return rejected;
  }
}
function normalizeIterator(it: unknown, deferFirst: unknown) {
  let first: unknown = true;
  let buffered: unknown = null;
  return {
    next() {
      if (first) {
        first = false;
        const r: unknown = it.next();
        if (r && typeof r.then === "function") return r;
        return deferFirst ? Promise.resolve(r) : syncThenable(r);
      }
      if (buffered) {
        const b: unknown = buffered;
        buffered = null;
        return b;
      }
      let latest: unknown = pullStep(it);
      if (latest && typeof latest.then === "function") return latest;
      let result: unknown = latest;
      while (!latest.done) {
        const peek: unknown = pullStep(it);
        if (peek && typeof peek.then === "function") {
          buffered = peek;
          break;
        }
        latest = peek;
        if (!latest.done) result = latest;else if (result !== latest) buffered = Promise.resolve(latest);
      }
      return Promise.resolve(result);
    },
    return(value: unknown) {
      buffered = null;
      return forwardIteratorReturn(it, value);
    }
  };
}
function applyPatches(target: unknown, patches: unknown) {
  for (const patch: unknown of patches) {
    const path: unknown = patch[0];
    let current: unknown = target;
    for (let i: unknown = 0; i < path.length - 1; i++) current = current[path[i]];
    const key: unknown = path[path.length - 1];
    if (patch.length === 1) {
      Array.isArray(current) ? current.splice(key, 1) : delete current[key];
    } else if (patch.length === 3) {
      current.splice(key, 0, patch[1]);
    } else {
      current[key] = patch[1];
    }
  }
}
function isAsyncIterable(v: unknown) {
  return v != null && typeof v[Symbol.asyncIterator] === "function";
}
function noHydrationId() {
  const o: unknown = getOwner();
  return !o || o.id == null;
}
function wrapFirstYield(iterable: unknown, activate: unknown, quiet: unknown) {
  const srcIt: unknown = iterable[Symbol.asyncIterator]();
  let step: unknown = 0;
  return {
    [Symbol.asyncIterator]() {
      return {
        next() {
          if (step === 0) {
            step = 1;
            return syncThenable({
              done: false,
              value: quiet
            });
          }
          const p: unknown = srcIt.next();
          if (step === 1) {
            step = 2;
            return p.then((r: unknown) => {
              activate?.();
              return r.done ? r : {
                done: false,
                value: quiet
              };
            });
          }
          return p;
        },
        return(value: unknown) {
          return forwardIteratorReturn(srcIt, value);
        }
      };
    }
  };
}
function adoptedAnswerStream(thenable: unknown, onLanded: unknown, onRejected: unknown) {
  let pulled: unknown = false;
  return {
    [Symbol.asyncIterator]() {
      return {
        next() {
          if (pulled) {
            onLanded();
            return Promise.resolve({
              done: true,
              value: undefined
            });
          }
          pulled = true;
          return {
            then(res: unknown, rej: unknown) {
              thenable.then((v: unknown) => res({
                done: false,
                value: v
              }), (e: unknown) => {
                onRejected();
                rej(e);
              });
            }
          };
        }
      };
    }
  };
}
function hydrateSignalFromAsyncIterable(coreFn: unknown, compute: unknown, options: unknown) {
  const parent: unknown = getOwner();
  const expectedId: unknown = peekNextChildId(parent);
  if (!sharedConfig.has(expectedId)) return null;
  const loaded: unknown = sharedConfig.load(expectedId);
  if (!isAsyncIterable(loaded)) return null;
  const base: unknown = normalizeIterator(loaded[Symbol.asyncIterator](), hasLoadingWindow(options));
  let terminal: unknown = false;
  const it: unknown = {
    next() {
      const p: unknown = base.next();
      return {
        then(res: unknown, rej: unknown) {
          return p.then((r: unknown) => {
            if (r.done) terminal = true;
            return res(r);
          }, (e: unknown) => {
            terminal = true;
            if (rej) return rej(e);
            throw e;
          });
        }
      };
    },
    return(value: unknown) {
      return base.return(value);
    }
  };
  const iterable: unknown = {
    [Symbol.asyncIterator]() {
      return it;
    }
  };
  return coreFn((prev: unknown) => {
    if (terminal) return compute(prev);
    subFetch(compute, prev);
    return iterable;
  }, options);
}
function withHydrationGate(create: unknown) {
  const [hydrated, setHydrated] = runWithOwner(null, () => createSignal$1(false, {
    ownedWrite: true
  }));
  const result: unknown = create(hydrated);
  setHydrated(true);
  return result;
}
function hydrateSignalLike(coreFn: unknown, fn: unknown, options: unknown) {
  if (options?.transparent || noHydrationId()) return coreFn(fn, options);
  markTopLevelSnapshotScope();
  const ssrSource: unknown = options?.ssrSource;
  if (ssrSource === "client") {
    return withHydrationGate((hydrated: unknown) => coreFn((prev: unknown) => {
      if (!hydrated()) return UNASKED;
      return fn(prev);
    }, options));
  }
  if (ssrSource === "hybrid" && sharedConfig.has(peekNextChildId(getOwner()))) {
    let takeover: unknown;
    const detect: unknown = (prev: unknown) => {
      const r: unknown = fn(prev);
      takeover = isAsyncIterable(r);
      return r;
    };
    const [hydrated, setHydrated] = createSignal$1(false, {
      ownedWrite: true
    });
    let live: unknown = false;
    const flip: unknown = () => {
      if (!live) setHydrated(true);
    };
    let adopted: unknown = false;
    let creating: unknown = true;
    let landedOnCreate: unknown = false;
    const result: unknown = coreFn((prev: unknown) => {
      if (live) return fn(prev);
      if (hydrated()) {
        live = true;
        const r: unknown = fn(prev);
        return isAsyncIterable(r) ? wrapFirstYield(r, undefined, prev) : r;
      }
      if (adopted) {
        live = true;
        return fn(prev);
      }
      let answer: unknown;
      try {
        answer = readSerializedOrCompute(detect, prev, options);
      } catch (e: unknown) {
        if (takeover) live = true;
        throw e;
      }
      if (!takeover) return answer;
      adopted = true;
      if (answer != null && typeof answer.then === "function") return adoptedAnswerStream(answer, flip, () => live = true);
      if (creating) landedOnCreate = true;else queueMicrotask(flip);
      return answer;
    }, options);
    creating = false;
    if (landedOnCreate) flip();
    return result;
  }
  const aiResult: unknown = hydrateSignalFromAsyncIterable(coreFn, fn, options);
  if (aiResult !== null) return aiResult;
  return coreFn((prev: unknown) => readSerializedOrCompute(fn, prev, options, true), options);
}
function hydratedCreateMemo(compute: unknown, options: unknown) {
  if (!sharedConfig.hydrating) return createMemo$1(compute, options);
  return hydrateSignalLike(createMemo$1, compute, options);
}
function hydratedCreateSignal(fn: unknown, second: unknown) {
  if (typeof fn !== "function" || !sharedConfig.hydrating) return createSignal$1(fn, second);
  return hydrateSignalLike(createSignal$1, fn, second);
}
function hydratedCreateErrorBoundary(fn: unknown, fallback: unknown) {
  if (sharedConfig.hydrating && !noHydrationId()) {
    markTopLevelSnapshotScope();
    const expectedId: unknown = peekNextChildId(getOwner());
    if (sharedConfig.has(expectedId)) {
      const err: unknown = sharedConfig.load(expectedId);
      let o: unknown;
      const read: unknown = createErrorBoundary$1(() => _hydratingValue ? hydrateWindow(0, fn, 0, (o = getOwner(), o._parent._nc = 1, ~clock)) : fn(), (e: unknown, reset: unknown) => (o = 0, fallback(e, reset)));
      if (o) runWithOwner(o, () => createRenderEffect$1(() => {
        if (o) throw o = 0, err;
      }, noop));
      return read;
    }
  }
  return createErrorBoundary$1(fn, fallback);
}
function hydratedCreateRoot(init: unknown, options: unknown) {
  return createRoot$1(sharedConfig.hydrating ? (dispose: unknown) => {
    markTopLevelSnapshotScope();
    return init(dispose);
  } : init, options);
}
function hydratedEffect(coreFn: unknown, compute: unknown, effectFn: unknown, options: unknown) {
  if (!sharedConfig.hydrating || options?.transparent || noHydrationId()) return coreFn(compute, effectFn, options);
  const ssrSource: unknown = options?.ssrSource;
  if (ssrSource === "client") {
    let active: unknown = false;
    withHydrationGate((hydrated: unknown) => coreFn((prev: unknown) => {
      if (!hydrated()) return prev;
      active = true;
      return compute(prev);
    }, (next: unknown, prev: unknown) => {
      if (!active) return;
      return effectFn(next, prev);
    }, options));
    return;
  }
  markTopLevelSnapshotScope();
  coreFn((prev: unknown) => readSerializedOrCompute(compute, prev), effectFn, options);
}
function hydratedCreateRenderEffect(compute: unknown, effectFn: unknown, options: unknown) {
  return hydratedEffect(createRenderEffect$1, compute, effectFn, options);
}
function hydratedCreateEffect(compute: unknown, effectFn: unknown, options: unknown) {
  return hydratedEffect(createEffect$1, compute, effectFn, options);
}
function lazyHydrationLookup(comp: unknown, moduleUrl: unknown, exportName: unknown) {
  const o: unknown = getOwner();
  const key: unknown = o && o.id != null ? peekNextChildId(o) : undefined;
  const cached: unknown = key != null ? globalThis._$HY?.modules?.[key] : undefined;
  if (cached) {
    const component: unknown = exportName ? cached[exportName] : cached.default;
    return () => component;
  }
  if (!comp && moduleUrl) {
    throw new Error(`lazy() module "${moduleUrl}" (hydration id "${key}") was not preloaded before hydration` + ".");
  }
  return comp;
}
function enableHydration() {
  createRoot = hydratedCreateRoot;
  _createMemo = hydratedCreateMemo;
  createSignal = hydratedCreateSignal;
  _createErrorBoundary = hydratedCreateErrorBoundary;
  _hydrateSignalLike = hydrateSignalLike;
  _hydrateStoreLike = hydrateStoreLike;
  createRenderEffect = hydratedCreateRenderEffect;
  _createEffect = hydratedCreateEffect;
  _createLoadingBoundary = hydratedCreateLoadingBoundary;
  _lazyHydrationLookup = lazyHydrationLookup;
  sharedConfig.holdHydration = () => {
    _pendingBoundaries++;
    return () => {
      _pendingBoundaries--;
      checkHydrationComplete();
    };
  };
  sharedConfig.getNextContextId = hydrationGetNextContextId;
  sharedConfig.isHydrationInProgress = isHydrationInProgress;
  sharedConfig.onHydrationEnd = onHydrationEnd;
  sharedConfig.isClaiming = isClaiming;
  const hy: unknown = globalThis._$HY;
  if (hy && !hy.f) {
    hy.f = fragmentPolicy;
    const prevFe: unknown = hy.fe;
    hy.fe = (id: unknown, parent: unknown) => {
      prevFe && prevFe(id, parent);
      for (const sub: unknown of _revealSubs) sub(id, parent);
    };
    watchTruncation(hy);
  }
  _hydratingValue = sharedConfig.hydrating;
  _doneValue = sharedConfig.done;
  Object.defineProperty(sharedConfig, "hydrating", {
    get() {
      return _hydratingValue;
    },
    set(v: unknown) {
      const was: unknown = _hydratingValue;
      _hydratingValue = v;
      if (!was && v) {
        _hydrationDone = false;
        _doneValue = false;
        setSnapshotCapture(true);
        _snapshotRootOwner = null;
      } else if (was && !v) {
        if (_snapshotRootOwner) {
          releaseSnapshotScope(_snapshotRootOwner);
          releaseLiveScope(_snapshotRootOwner);
          _snapshotRootOwner = null;
        }
        checkHydrationComplete();
      }
    },
    configurable: true,
    enumerable: true
  });
  Object.defineProperty(sharedConfig, "done", {
    get() {
      return _doneValue;
    },
    set(v: unknown) {
      _doneValue = v;
      if (v) drainHydrationCallbacks();
    },
    configurable: true,
    enumerable: true
  });
}
function enableServerComponentHydration() {
  sharedConfig.holdBoundary = (id: unknown) => {
    const release: unknown = initBoundaryResume(getOwner(), id)[2];
    return () => {
      release();
      return checkHydrationComplete();
    };
  };
  sharedConfig.hydrateWindow = hydrateWindow;
  _ownedFragment = ownedFragment;
  const hy: unknown = globalThis._$HY;
  if (hy && !hy.fr) {
    hy.fr = {
      pending: anyFragmentPending,
      subscribe: subscribeFragments
    };
  }
}
const createMemo: unknown = (...args) => {
  return (_createMemo || createMemo$1)(...args);
};
let createSignal: unknown = createSignal$1;
const createErrorBoundary: unknown = (...args) => (_createErrorBoundary || createErrorBoundary$1)(...args);
function createRevealOrder(fn: unknown, options: unknown) {
  return createRevealOrder$1(fn, options);
}
const createOptimistic: unknown = (...args) => {
  return typeof args[0] === "function" && sharedConfig.hydrating ? _hydrateSignalLike(createOptimistic$1, args[0], args[1]) : createOptimistic$1(...args);
};
const createDeferred: unknown = (fn: unknown, options: unknown) => sharedConfig.hydrating ? _hydrateSignalLike(createDeferred$1, fn, options) : createDeferred$1(fn, options);
const createProjection: unknown = (...args) => {
  return sharedConfig.hydrating ? _hydrateStoreLike(createProjection$1, args[0], args[1] ?? {}, args[2]) : createProjection$1(...args);
};
const createStore: unknown = (...args) => {
  return typeof args[0] === "function" && sharedConfig.hydrating ? _hydrateStoreLike(createStore$1, args[0], args[1] ?? {}, args[2]) : createStore$1(...args);
};
const createOptimisticStore: unknown = (...args) => {
  return typeof args[0] === "function" && sharedConfig.hydrating ? _hydrateStoreLike(createOptimisticStore$1, args[0], args[1] ?? {}, args[2]) : createOptimisticStore$1(...args);
};
let createRoot: unknown = createRoot$1;
let createRenderEffect: unknown = createRenderEffect$1;
const createEffect: unknown = (...args) => (_createEffect || createEffect$1)(...args);
function createBoundaryTrigger() {
  setSnapshotCapture(false);
  const [s, set] = createSignal$1(undefined, {
    equals: false
  });
  s();
  setSnapshotCapture(true);
  return set;
}
function hydrateWindow(id: unknown, fn: unknown, scope: unknown, o: unknown = getOwner()) {
  const prevRegistry: unknown = sharedConfig.registry;
  const prevGather: unknown = sharedConfig.gather;
  const prevHydrating: unknown = _hydratingValue;
  const prevClaim: unknown = _claimOwner;
  const own: unknown = !_snapshotRootOwner && o;
  const capture: unknown = own && _hydrationDone;
  if (scope) {
    sharedConfig.registry = scope.registry;
    sharedConfig.gather = scope.gather;
  }
  try {
    if (id) sharedConfig.gather?.(id);
    _hydratingValue = true;
    _claimOwner = o;
    _claimRound = clock;
    if (own) {
      if (capture) setSnapshotCapture(true);
      markSnapshotScope(own);
      openLiveScope(own);
      _snapshotRootOwner = own;
    }
    return fn();
  } finally {
    _hydratingValue = prevHydrating;
    _claimOwner = prevClaim;
    if (scope) {
      sharedConfig.registry = prevRegistry;
      sharedConfig.gather = prevGather;
    }
    if (own) {
      _snapshotRootOwner = null;
      releaseSnapshotScope(own);
      releaseLiveScope(own);
      if (capture) clearSnapshots();
    }
  }
}
function resumeBoundaryHydration(o: unknown, id: unknown, set: unknown, release: unknown, shouldHydrate: unknown = true) {
  const scope: unknown = sharedConfig.boundaryScopes?.get(id);
  if (!release()) return;
  if (isDisposed(o)) {
    checkHydrationComplete();
    return;
  }
  _hydratingValue = false;
  shouldHydrate ? hydrateWindow(id, () => {
    set();
    flush();
  }, scope, o) : servedPass(set, shouldHydrate === 0 && o)();
  flush();
  checkHydrationComplete();
}
function initBoundaryResume(o: unknown, id: unknown) {
  _pendingBoundaries++;
  o._hp = 1;
  sharedConfig.captureBoundaryScope?.(id);
  let released: unknown = false;
  const release: unknown = () => {
    if (released) return false;
    released = true;
    _pendingBoundaries--;
    o._hp = 0;
    sharedConfig.boundaryScopes?.delete(id);
    const claim: unknown = _fragments.get(id);
    if (claim) claim.claimed = false;
    return true;
  };
  onCleanup(() => {
    if (!isDisposed(o)) return;
    sharedConfig.cleanupFragment?.(id);
    if (release()) checkHydrationComplete();
  });
  const set: unknown = createBoundaryTrigger();
  return [set, (shouldHydrate: unknown) => resumeBoundaryHydration(o, id, set, release, shouldHydrate), release];
}
const _fragments: unknown = new Map();
const _truncated: unknown = new Set();
const _revealSubs: unknown = new Set();
const _truncationRejectors: unknown = new Map();
function fragmentState(id: unknown) {
  let f: unknown = _fragments.get(id);
  if (!f) _fragments.set(id, f = {});
  return f;
}
let _ownedFragment: unknown;
function fragmentPolicy(id: unknown) {
  const f: unknown = fragmentState(id);
  if (!_hydrationDone || f.claimed || _ownedFragment !== undefined && _ownedFragment(id)) return globalThis.$dfr(id);
  f.held = true;
  return 0;
}
function ownedFragment(id: unknown) {
  const hy: unknown = globalThis._$HY;
  const pl: unknown = document.getElementById("pl-" + id);
  return !!(pl && hy.fa && hy.fa(pl));
}
function replayHeldFragment(id: unknown) {
  const f: unknown = _fragments.get(id);
  if (f && f.held) {
    f.held = false;
    globalThis.$dfr(id);
  }
}
function claimFragment(id: unknown) {
  fragmentState(id).claimed = true;
  replayHeldFragment(id);
}
function fragmentPending(hy: unknown, id: unknown) {
  if (_truncated.has(id) || hy.v && hy.v[id]) return false;
  const ref: unknown = hy.r[id + "_fr"];
  if (!ref || typeof ref !== "object") return false;
  return !ref.s || fragmentParked(id);
}
function fragmentSuperseded(id: unknown) {
  const hy: unknown = globalThis._$HY;
  if (hy && hy.v && hy.v[id]) return false;
  if (document.getElementById(id)) return false;
  return !!document.getElementById("pl-" + id);
}
function fragmentParked(id: unknown) {
  const hy: unknown = globalThis._$HY;
  if (hy && hy.v && hy.v[id]) return false;
  return !!document.getElementById(id) && !!document.getElementById("pl-" + id);
}
function whenRevealed(id: unknown, cb: unknown) {
  if (!fragmentParked(id)) return cb();
  const unsubscribe: unknown = subscribeFragments((revealed: unknown) => {
    if (revealed !== id) return;
    unsubscribe();
    queueMicrotask(cb);
  });
}
function anyFragmentPending() {
  const hy: unknown = globalThis._$HY;
  if (!hy || !hy.r) return false;
  for (const key: unknown in hy.r) {
    if (key.length > 3 && key.endsWith("_fr") && fragmentPending(hy, key.slice(0, -3))) {
      return true;
    }
  }
  return false;
}
function subscribeFragments(cb: unknown) {
  _revealSubs.add(cb);
  return () => _revealSubs.delete(cb);
}
function watchTruncation(hy: unknown) {
  const sweep: unknown = () => {
    if (!hy.r) return;
    const consumed: unknown = dropTruncatedRefs(hy);
    for (const key: unknown in hy.r) {
      if (key.length <= 3 || !key.endsWith("_fr")) continue;
      const ref: unknown = hy.r[key];
      if (ref && typeof ref === "object" && !ref.s) markTruncated(hy, key.slice(0, -3));
    }
    setTimeout(() => rejectTruncatedRefs(consumed));
  };
  if (typeof document === "undefined") return;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sweep, {
    once: true
  });else if (hy.s) sweep();
}
function dropTruncatedRefs(hy: unknown) {
  const consumed: unknown = [];
  const R: unknown = globalThis.$R;
  if (!R || typeof R !== "object") return consumed;
  let registryKeys: unknown;
  const sweep: unknown = (entry: unknown) => {
    if (!entry || typeof entry !== "object" || typeof entry.f !== "function" || !entry.p || typeof entry.p.then !== "function" || entry.p.s) return;
    if (!registryKeys) {
      registryKeys = new Map();
      for (const key: unknown in hy.r) registryKeys.set(hy.r[key], key);
    }
    const key: unknown = registryKeys.get(entry.p);
    if (key === undefined) consumed.push(entry);else if (!key.endsWith("_fr")) delete hy.r[key];
  };
  for (const key: unknown in R) {
    const value: unknown = R[key];
    if (Array.isArray(value)) for (const entry: unknown of value) sweep(entry);else sweep(value);
  }
  return consumed;
}
function rejectTruncatedRefs(consumed: unknown) {
  for (const entry: unknown of consumed) {
    if (entry.p.s) continue;
    const err: unknown = new Error("Hydration value was truncated: the stream ended before it settled.");
    entry.f(err);
    entry.p.s = 2;
    entry.p.v = err;
    entry.p.then(undefined, noop);
  }
}
function markTruncated(hy: unknown, id: unknown) {
  if (_truncated.has(id)) return;
  _truncated.add(id);
  const err: unknown = new Error(`Hydration fragment "${id}" was truncated: the stream ended before its content arrived.`);
  const ref: unknown = hy.r[id + "_fr"];
  if (ref && typeof ref === "object") {
    ref.s = 2;
    ref.v = err;
  }
  const reject: unknown = _truncationRejectors.get(id);
  if (reject) {
    _truncationRejectors.delete(id);
    reject(err);
  }
  for (const sub: unknown of _revealSubs) sub(id);
}
function fragmentAbort(id: unknown) {
  return new Promise((_: unknown, reject: unknown) => _truncationRejectors.set(id, reject));
}
function waitAndResume(p: unknown, resume: unknown, assetPromise: unknown, hydrateRejected: unknown = true, abort: unknown) {
  const data: unknown = (abort ? Promise.race([Promise.resolve(p), abort]) : Promise.resolve(p)).then(() => {
    if (p && typeof p === "object") p.s = 1;
    return true;
  }, (err: unknown) => {
    if (p && typeof p === "object") {
      p.s = 2;
      p.v = err;
    }
    return hydrateRejected;
  });
  if (!assetPromise) {
    data.then((shouldHydrate: unknown) => resume(shouldHydrate));
    return;
  }
  const assets: unknown = assetPromise.then(() => true, (err: unknown) => {
    reportAssetFailure(err);
    return false;
  });
  Promise.all([data, assets]).then(([dataHydrate, assetsOk]) => resume(assetsOk ? dataHydrate : false));
}
function reportAssetFailure(err: unknown) {
  console.error("Hydration module preload failed; rendering boundary content on the client:", err);
}
function scheduleResumeAfterAssets(id: unknown, resume: unknown, assetPromise: unknown) {
  sharedConfig.gather?.(id);
  const doResume: unknown = () => queueMicrotask(resume);
  if (assetPromise) {
    assetPromise.then(doResume, (err: unknown) => {
      reportAssetFailure(err);
      queueMicrotask(() => resume(false));
    });
    return true;
  }
  doResume();
  return false;
}
const createLoadingBoundary: unknown = (fn: unknown, fallback: unknown, options: unknown) => (_createLoadingBoundary || createLoadingBoundary$1)(fn, fallback, options);
const boundaryAssets: unknown = (id: unknown) => sharedConfig.loadModuleAssets?.(sharedConfig.load(id + "_assets"));
function hydratedCreateLoadingBoundary(fn: unknown, fallback: unknown, options: unknown) {
  if (!sharedConfig.hydrating || noHydrationId()) return createLoadingBoundary$1(fn, fallback, options);
  let settledSerializationResumeQueued: unknown = false;
  return createMemo$1(() => {
    const o: unknown = getOwner();
    const id: unknown = o.id;
    const assetPromise: unknown = sharedConfig.hydrating ? boundaryAssets(id) : undefined;
    if (sharedConfig.hydrating && sharedConfig.has(id)) {
      const ref: unknown = sharedConfig.load(id);
      let p: unknown;
      if (ref) {
        if (typeof ref !== "object" || ref.s == null) p = ref;else if (ref.s === 1 || ref.s === 2) sharedConfig.gather?.(id);else p = ref;
      }
      if (ref && typeof ref === "object" && ref.s === 1 && p == null && !settledSerializationResumeQueued) {
        if (assetPromise) {
          settledSerializationResumeQueued = true;
          const [, resume] = initBoundaryResume(o, id);
          scheduleResumeAfterAssets(id, resume, assetPromise);
          return undefined;
        }
        return createLoadingBoundary$1(fn, fallback, options);
      }
      if (p) {
        const [, resume, release] = initBoundaryResume(o, id);
        if (p !== "$$f") {
          waitAndResume(p, resume, assetPromise);
        } else {
          const [open, setOpen] = createSignal$1();
          const afterAssets: unknown = () => {
            release();
            setOpen(1);
            checkHydrationComplete();
          };
          waitAndResume(1, afterAssets, assetPromise);
          return createLoadingBoundary$1(() => {
            if (!open()) throw new NotReadyError(getOwner());
            return fn();
          }, () => createRoot$1(fallback, {
            id
          }), options);
        }
        return fallback();
      }
    }
    if (sharedConfig.hydrating && sharedConfig.has(id + "_fr") && !settledSerializationResumeQueued) {
      const fr: unknown = sharedConfig.load(id + "_fr");
      replayHeldFragment(id);
      const s: unknown = fr && typeof fr === "object" ? fr.s === 1 && fragmentParked(id) ? 0 : fr.s : 0;
      const unclaimed: unknown = !isClaiming();
      if (s === 2 || unclaimed) fr.catch?.(noop);
      if (unclaimed || s === 1 && !assetPromise && !fragmentSuperseded(id)) {
        sharedConfig.gather?.(id);
        return createLoadingBoundary$1(fn, fallback, options);
      }
      settledSerializationResumeQueued = true;
      const [, resume] = initBoundaryResume(o, id);
      if (s === 1 && fragmentSuperseded(id)) {
        waitAndResume(1, () => resume(false), assetPromise);
        return fallback();
      }
      if (s === 1 || s === 2) {
        if (s === 2) {
          waitAndResume(1, () => resume(0), assetPromise);
          return undefined;
        }
        scheduleResumeAfterAssets(id, resume, assetPromise);
        return undefined;
      }
      claimFragment(id);
      const hy: unknown = globalThis._$HY;
      const revealed: unknown = hy.v?.[id];
      waitAndResume(fr, (shouldHydrate: unknown) => {
        if (shouldHydrate) {
          whenRevealed(id, () => {
            const assets: unknown = boundaryAssets(id);
            assets ? waitAndResume(true, resume, assets) : resume(true);
          });
        } else {
          if (!revealed) hy.v?.[id]?.forEach?.((n: unknown) => n.remove());
          resume(shouldHydrate);
        }
      }, assetPromise, 0, fragmentAbort(id));
      return revealed ? undefined : fallback();
    }
    if (assetPromise && !sharedConfig.has(id)) {
      const [, resume] = initBoundaryResume(o, id);
      assetPromise.then(() => resume(), (err: unknown) => {
        reportAssetFailure(err);
        resume(false);
      });
      return undefined;
    }
    return createLoadingBoundary$1(fn, fallback, options);
  });
}
function NoHydration(props: unknown) {
  const o: unknown = createOwner();
  return runWithOwner(o, () => {
    setContext(NoHydrateContext, true);
    if (isHydrating()) return undefined;
    return props.children;
  });
}
function Hydration(props: unknown) {
  return props.children;
}
function invokeComponent(Comp: (props: unknown) => unknown, props: unknown): unknown {
  return Comp(props);
}
function createComponent(Comp: (props: unknown) => unknown, props: unknown, name: unknown, loc: unknown) {
  return untrack(() => invokeComponent(Comp, props || {}));
}
function lazy(fn: unknown, options: unknown, moduleUrl: unknown) {
  const exportName: unknown = options?.export;
  let comp: unknown;
  let p: unknown;
  const load: unknown = () => {
    if (p) return p;
    const cur: unknown = p = fn();
    if (tracing) p = undefined;
    cur.then((mod: unknown) => {
      comp = () => exportName ? mod[exportName] : mod.default;
    }, () => {
      if (p === cur) p = undefined;
    });
    return cur;
  };
  const wrap: unknown = (props: unknown) => {
    if (sharedConfig.hydrating) comp = _lazyHydrationLookup(comp, moduleUrl, exportName);
    let local: unknown = comp;
    if (!local) {
      load();
      local = createMemo$1(() => {
        const cur: unknown = load();
        const read: unknown = cur.then((mod: unknown) => exportName ? mod[exportName] : mod.default);
        return read;
      });
    }
    let Comp: unknown;
    return createMemo$1(() => (Comp = (comp || local)()) ? createComponent(Comp, props) : "", {
      sync: true
    });
  };
  wrap.preload = load;
  wrap.moduleUrl = moduleUrl;
  return wrap;
}
function lazyModule(fn: unknown, moduleUrl: unknown) {
  let p: unknown;
  let mod: unknown;
  const load: unknown = () => {
    if (p) return p;
    const cur: unknown = p = fn();
    if (tracing) p = undefined;
    cur.then((m: unknown) => {
      mod = m;
    }, () => {
      if (p === cur) p = undefined;
    });
    return cur;
  };
  const read: unknown = load;
  read.preload = load;
  read.peek = () => {
    if (!sharedConfig.hydrating) return mod;
    const cached: unknown = moduleUrl ? globalThis._$HY?.modules?.[moduleUrl] : undefined;
    if (cached) mod = cached;
    return cached;
  };
  read.moduleUrl = moduleUrl;
  return read;
}
let counter: unknown = 0;
function createUniqueId() {
  return sharedConfig.hydrating ? sharedConfig.getNextContextId() : `cl-${counter++}`;
}
const COMPONENT_BINDING: unknown = /*#__PURE__*/Symbol.for("solid.component-binding");
const FLIGHT: unknown = /*#__PURE__*/Symbol("solid.dynamic-flight");
function bindingOf(value: unknown) {
  return value?.[COMPONENT_BINDING] || undefined;
}
function dynamicCore(source: unknown, options: unknown, tagArm: unknown) {
  if (options?.static) return staticDynamic(untrack(source), tagArm);
  const sites: unknown = new Set();
  let deliveredAddress: unknown;
  let kept: unknown;
  const resolveBinding: unknown = (next: unknown, prev: unknown) => {
    const binding: unknown = bindingOf(next);
    if (!binding) return next;
    deliveredAddress = binding.address;
    const prevBinding: unknown = bindingOf(prev);
    if (prevBinding && prevBinding.component === binding.component) {
      for (const deliver: unknown of sites) deliver(binding.address);
      kept = prev;
      return prev;
    }
    return next;
  };
  const sameInstance: unknown = (prev: unknown, next: unknown) => {
    if (next === kept) {
      kept = undefined;
      if (prev === next) return true;
    }
    const held: unknown = bindingOf(prev);
    const incoming: unknown = bindingOf(next);
    if (!held || !incoming || held.component !== incoming.component) return prev === next;
    if (deliveredAddress === undefined) return held.address === incoming.address;
    if (incoming.address !== deliveredAddress) {
      deliveredAddress = incoming.address;
      for (const deliver: unknown of sites) deliver(incoming.address);
    }
    return true;
  };
  const cached: unknown = createMemo((prev: unknown) => {
    const next: unknown = source();
    if (!next || typeof next.then !== "function") return resolveBinding(next, prev);
    return {
      [FLIGHT]: next
    };
  }, {
    lazy: true,
    equals: sameInstance
  });
  return (props: unknown) => {
    if (sharedConfig.hydrating) {
      try {
        untrack(cached);
      } catch {}
    }
    let latest: unknown = 0;
    const value: unknown = createMemo((prev: unknown) => {
      const c: unknown = cached();
      if (!c || !c[FLIGHT]) return resolveBinding(c, prev);
      const next: unknown = c[FLIGHT];
      const token: unknown = ++latest;
      return {
        then: (onFulfilled: unknown, onRejected: unknown) => next.then((resolved: unknown) => {
          const landed: unknown = token === latest ? resolveBinding(resolved, prev) : resolved;
          return onFulfilled ? onFulfilled(landed) : landed;
        }, onRejected)
      };
    }, {
      equals: sameInstance
    });
    return createMemo(() => {
      const component: unknown = value();
      switch (typeof component) {
        case "function":
          {
            const binding: unknown = bindingOf(component);
            if (binding) {
              const [address, setAddress] = createSignal(deliveredAddress ??= binding.address, {
                ownedWrite: true
              });
              sites.add(setAddress);
              onCleanup(() => sites.delete(setAddress));
              return untrack(() => binding.component(props, address));
            }
            return untrack(() => component(props));
          }
        case "string":
          return tagArm ? tagArm(component, props) : undefined;
      }
    });
  };
}
function staticDynamic(component: unknown, tagArm: unknown) {
  if (typeof component === "function") {
    const binding: unknown = bindingOf(component);
    if (binding) {
      const address: unknown = () => binding.address;
      return (props: unknown) => untrack(() => binding.component(props, address));
    }
    return (props: unknown) => untrack(() => component(props));
  }
  if (typeof component === "string" && tagArm) return (props: unknown) => tagArm(component, props);
  return () => undefined;
}
const dynamicComponent: unknown = dynamicCore;
const narrowedError: unknown = (name: unknown) => {
  throw `Stale read from <${name}>.`;
};
function For(props: unknown) {
  const options: unknown = "fallback" in props ? {
    keyed: props.keyed,
    fallback: () => props.fallback
  } : {
    keyed: props.keyed
  };
  return mapArray(() => props.each, props.children, options);
}
function Repeat(props: unknown) {
  const options: unknown = "fallback" in props ? {
    fallback: () => props.fallback
  } : {};
  options.from = () => props.from;
  return repeat(() => props.count, (index: unknown, c: unknown = props.children) => typeof c === "function" ? c(index) : c, options);
}
function Show(props: unknown) {
  const keyed: unknown = props.keyed;
  const conditionValue: unknown = createMemo$1(() => props.when, undefined);
  const condition: unknown = keyed ? conditionValue : createMemo$1(conditionValue, {
    equals: (a: unknown, b: unknown) => !a === !b,
    sync: true
  });
  let shown: unknown;
  return createMemo$1(() => {
    const c: unknown = condition(),
      run: unknown = shown = {};
    if (c) {
      const child: unknown = props.children;
      const fn: unknown = typeof child === "function" && child.length > 0;
      return fn ? keyed ? untrack(() => child(c), IS_DEV) : untrack(() => child(() => {
        verdict && shown === run || condition() || narrowedError("Show");
        return conditionValue();
      }), IS_DEV) : child;
    }
    return props.fallback;
  }, {
    sync: true
  });
}
function Switch(props: unknown) {
  const chs: unknown = children(() => props.children);
  const switchFunc: unknown = createMemo$1(() => {
    const mps: unknown = chs.toArray();
    let func: unknown = () => undefined;
    for (let i: unknown = 0; i < mps.length; i++) {
      const index: unknown = i;
      const mp: unknown = mps[i];
      if (mp == null) continue;
      const prevFunc: unknown = func;
      const conditionValue: unknown = createMemo$1(() => prevFunc() ? undefined : mp.when, undefined);
      const condition: unknown = mp.keyed ? conditionValue : createMemo$1(conditionValue, {
        equals: (a: unknown, b: unknown) => !a === !b,
        sync: true
      });
      func = () => {
        const prev: unknown = prevFunc();
        if (prev) return prev;
        const c: unknown = condition();
        return c ? [index, c, conditionValue, mp] : undefined;
      };
    }
    return func;
  }, {
    sync: true
  });
  let shown: unknown;
  return createMemo$1(() => {
    const sel: unknown = shown = switchFunc()();
    if (!sel) return props.fallback;
    const [index, value, conditionValue, mp] = sel;
    const child: unknown = mp.children;
    const fn: unknown = typeof child === "function" && child.length > 0;
    return fn ? mp.keyed ? untrack(() => child(value), IS_DEV) : untrack(() => child(() => {
      verdict && shown === sel || untrack(switchFunc)()?.[0] === index || narrowedError("Match");
      return conditionValue();
    }), IS_DEV) : child;
  }, {
    sync: true
  });
}
function Match(props: unknown) {
  return props;
}
function Errored(props: unknown) {
  return createErrorBoundary(() => props.children, (err: unknown, reset: unknown) => {
    const f: unknown = props.fallback;
    return typeof f === "function" ? f(err, reset) : f;
  });
}
function Loading(props: unknown) {
  const onOpt: unknown = "on" in props ? {
    on: () => props.on
  } : undefined;
  return createLoadingBoundary(() => props.children, () => props.fallback, onOpt);
}
function Reveal(props: unknown) {
  return createRevealOrder$1(() => props.children, {
    order: () => props.order ?? "sequential",
    collapsed: () => !!props.collapsed
  });
}
function ssrHandleError() {}
function ssrScope(fn: unknown) {
  return fn;
}
function runInServerComponentScope(fn: unknown, _options: unknown) {
  return fn();
}
function creationStamp() {
  return 0;
}
function beginEdgesRender() {
  return () => {};
}
function trackFillReads(fn: unknown) {
  return {
    result: fn(),
    reads: null,
    untracked: false
  };
}
function inServerComponentScope() {
  return false;
}
function inLiveServerComponentScope() {
  return false;
}
function ssrSanitizeError(value: unknown) {
  return value;
}
function reportServerError() {
  return {
    mapped: false
  };
}
function getProjectionTrace(value: unknown) {
  return undefined;
}
function shareAsyncIterable(source: unknown) {
  return source;
}
const OBSERVE: unknown = undefined;
const DEV: unknown = undefined;
export { $PROXY, $TRACK, NotReadyError, ROOT_ERROR_HOOK, TimeoutError, action, affects, configureClientErrors, createOwner, createReaction, createTrackedEffect, deep, enableExternalSource, enforceLoadingBoundary, flatten, flush, getNextChildId, getObserver, getOwner, heldRead, isDisposed, isEqual, isHidden, isPending, isStatic, isWrappable, latest, mapArray, markRaw, merge, omit, onCleanup, onFlush, onSettled, reconcile, refresh, repeat, resetErrorHalt, resolve, runRefCallback, runWithOwner, setReadWatch, setSignalIdentities, setSwapHook, setWriteHook, signalName, snapshot, storeName, strictReadTracked, until, untrack, $DEVCOMP, DEV, Errored, For, Hydration, Loading, Match, NoHydration, OBSERVE, Repeat, Reveal, Show, Switch, UNASKED, adoptedAnswerStream, applyPatches, beginEdgesRender, children, createComponent, createContext, createDeferred, createEffect, createErrorBoundary, createLoadingBoundary, createMemo, createOptimistic, createOptimisticStore, createProjection, createRenderEffect, createRevealOrder, createRoot, createSignal, createStore, createUniqueId, creationStamp, dynamicComponent, dynamicCore, enableHydration, enableServerComponentHydration, forwardIteratorReturn, from, getProjectionTrace, hasLoadingWindow, inLiveServerComponentScope, inServerComponentScope, isAsyncIterable, isHydratable, isHydrating, lazy, lazyModule, markTopLevelSnapshotScope, noHydrationId, onHydrationEnd, readHydratedValue, readSerializedOrCompute, reportServerError, runInServerComponentScope, shareAsyncIterable, sharedConfig, ssrHandleError, ssrSanitizeError, ssrScope, subFetch, syncThenable, trackFillReads, useContext, withHydrationGate, wrapFirstYield };
