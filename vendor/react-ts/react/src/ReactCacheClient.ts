import type { CacheCall } from "react-reconciler/src/ReactInternalTypes";
import { disableClientCache } from "shared/ReactFeatureFlags";
import ReactSharedInternals from "shared/ReactSharedInternals";
import { setIsCallingCachedFunctionInDEV } from "./ReactHooks";
function noopCache<A extends Iterable<unknown>, T>(fn: (...args: Array<unknown>) => T): () => T {
  return (function (...args: Array<unknown>): unknown {
    return fn(...args);
  } as () => T);
}
function resolveCacheCall(): CacheCall | void {
  let dispatcher = ReactSharedInternals.A;
  if (dispatcher === null && ReactSharedInternals.asyncContext !== null) {
    dispatcher = (ReactSharedInternals.asyncContext.getDispatcher as () => unknown)() as AsyncDispatcher | null;
  }
  return dispatcher === null ? ReactSharedInternals.C ?? undefined : dispatcher.cache;
}
function clientCache<A extends Iterable<unknown>, T>(fn: (...args: Array<unknown>) => T): () => T {
  return (function (...args: Array<unknown>): unknown {
    const call = resolveCacheCall();
    if (call === undefined) {
      return fn(...args);
    }
    const prevDispatcher = ReactSharedInternals.H;
    ReactSharedInternals.H = null;
    let prevIsCallingInDEV = false;
    
    try {
      return call(fn, args) as unknown;
    } finally {
      ReactSharedInternals.H = prevDispatcher;
      
    }
  } as () => T);
}
export const cache: unknown = disableClientCache ? noopCache : clientCache;
export function cacheSignal(): null | AbortSignal {
  return null;
}