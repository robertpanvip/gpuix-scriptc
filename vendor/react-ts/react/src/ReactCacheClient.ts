// @ts-nocheck
import type { CacheCall } from "react-reconciler/src/ReactInternalTypes";
import { disableClientCache } from "shared/ReactFeatureFlags";
import ReactSharedInternals from "shared/ReactSharedInternals";
import { setIsCallingCachedFunctionInDEV } from "./ReactHooks";
function noopCache<A extends Iterable<unknown>, T>(fn: () => T): () => T {
  return function (...args: Array<any>): any {
    return fn(...args);
  };
}
function resolveCacheCall(): CacheCall | void {
  let dispatcher = ReactSharedInternals.A;
  if (dispatcher === null && ReactSharedInternals.asyncContext !== null) {
    dispatcher = ReactSharedInternals.asyncContext.getDispatcher();
  }
  return dispatcher === null ? ReactSharedInternals.C ?? undefined : dispatcher.cache;
}
function clientCache<A extends Iterable<unknown>, T>(fn: () => T): () => T {
  return function (...args: Array<any>): any {
    const call = resolveCacheCall();
    if (call === undefined) {
      return fn(...args);
    }
    const prevDispatcher = ReactSharedInternals.H;
    ReactSharedInternals.H = null;
    let prevIsCallingInDEV = false;
    if (__DEV__) {
      prevIsCallingInDEV = setIsCallingCachedFunctionInDEV(true);
    }
    try {
      return call(fn, args) as any;
    } finally {
      ReactSharedInternals.H = prevDispatcher;
      if (__DEV__) {
        setIsCallingCachedFunctionInDEV(prevIsCallingInDEV);
      }
    }
  };
}
export const cache: any = disableClientCache ? noopCache : clientCache;
export function cacheSignal(): null | AbortSignal {
  return null;
}