import type { Thenable, FulfilledThenable, RejectedThenable } from "shared/ReactTypes";
import type { Lane } from "./ReactFiberLane";
import type { Transition } from "react/src/ReactStartTransition";
import { requestTransitionLane, ensureScheduleIsScheduled } from "./ReactFiberRootScheduler";
import { NoLane, holdLanes, releaseLanes } from "./ReactFiberLane";
import { hasScheduledTransitionWork, clearAsyncTransitionTimer } from "./ReactProfilerTimer";
import { enableComponentPerformanceTrack, enableProfilerTimer, enableDefaultTransitionIndicator } from "shared/ReactFeatureFlags";
import { clearEntangledAsyncTransitionTypes } from "./ReactFiberTransitionTypes";
import noop from "shared/noop";
import reportGlobalError from "shared/reportGlobalError";
let currentEntangledListeners: Array<() => unknown> | null = null;
let currentEntangledPendingCount: number = 0;
let currentEntangledLane: Lane = NoLane;
let currentEntangledActionThenable: Thenable<void> | null = null;
let isomorphicDefaultTransitionIndicator: void | null | (() => void | (() => void)) = undefined;
let pendingIsomorphicIndicator: null | (() => void) = null;
let pendingEntangledRoots: number = 0;
let needsIsomorphicIndicator: boolean = false;
export function entangleAsyncAction<S>(transition: Transition, thenable: Thenable<S>): Thenable<S> {
  if (currentEntangledListeners === null) {
    const entangledListeners: Array<() => unknown> = [];
    currentEntangledListeners = entangledListeners;
    currentEntangledPendingCount = 0;
    currentEntangledLane = requestTransitionLane(transition);
    holdLanes(currentEntangledLane);
    const entangledThenable: Thenable<void> = {
      status: "pending",
      value: undefined,
      then(resolve: (arg0: void) => unknown) {
        entangledListeners.push(resolve);
      }
    } as Thenable<void>;
    currentEntangledActionThenable = entangledThenable;
    if (enableDefaultTransitionIndicator) {
      needsIsomorphicIndicator = true;
      ensureScheduleIsScheduled();
    }
  }
  currentEntangledPendingCount++;
  (thenable as { then: (...args: Array<unknown>) => unknown }).then(pingEngtangledActionScope, pingEngtangledActionScope);
  return thenable;
}
function pingEngtangledActionScope() {
  if (--currentEntangledPendingCount === 0) {
    if (enableProfilerTimer && enableComponentPerformanceTrack) {
      if (!hasScheduledTransitionWork()) {
        clearAsyncTransitionTimer();
      }
    }
    clearEntangledAsyncTransitionTypes();
    if (pendingEntangledRoots === 0) {
      stopIsomorphicDefaultIndicator();
    }
    if (currentEntangledListeners !== null) {
      if (currentEntangledActionThenable !== null) {
        const fulfilledThenable: FulfilledThenable<void> = currentEntangledActionThenable as FulfilledThenable<void>;
        fulfilledThenable.status = "fulfilled";
      }
      const listeners = currentEntangledListeners;
      currentEntangledListeners = null;
      const lane = currentEntangledLane;
      currentEntangledLane = NoLane;
      releaseLanes(lane);
      currentEntangledActionThenable = null;
      needsIsomorphicIndicator = false;
      for (let i = 0; i < listeners.length; i++) {
        const listener = listeners[i];
        listener();
      }
    }
  }
}
type ChainedThenable<T> = {
  status: "pending";
  value: T | null;
  reason: unknown;
  then: (onFulfill: (value: T) => unknown, onReject: (error: unknown) => unknown) => void;
};
export function chainThenableValue<T>(thenable: Thenable<T>, result: T): ChainedThenable<T> {
  const listeners: Array<(arg0: T) => unknown> = [];
  const thenableWithOverride: ChainedThenable<T> = {
    status: "pending",
    value: null,
    reason: null,
    then(resolve: (arg0: T) => unknown) {
      listeners.push(resolve);
    }
  };
  (thenable as { then: (...args: Array<unknown>) => unknown }).then((value: T) => {
    const fulfilledThenable: FulfilledThenable<T> = thenableWithOverride as unknown as FulfilledThenable<T>;
    fulfilledThenable.status = "fulfilled";
    fulfilledThenable.value = result;
    for (let i = 0; i < listeners.length; i++) {
      const listener = listeners[i];
      listener(result);
    }
  }, (error: unknown) => {
    const rejectedThenable: RejectedThenable<T> = thenableWithOverride as unknown as RejectedThenable<T>;
    rejectedThenable.status = "rejected";
    rejectedThenable.reason = error;
    for (let i = 0; i < listeners.length; i++) {
      const listener = listeners[i];
      listener(undefined as T);
    }
  });
  return thenableWithOverride;
}
export function peekEntangledActionLane(): Lane {
  return currentEntangledLane;
}
export function peekEntangledActionThenable(): Thenable<void> | null {
  return currentEntangledActionThenable;
}
export function registerDefaultIndicator(onDefaultTransitionIndicator: () => void | (() => void)): void {
  if (!enableDefaultTransitionIndicator) {
    return;
  }
  if (isomorphicDefaultTransitionIndicator === undefined) {
    isomorphicDefaultTransitionIndicator = onDefaultTransitionIndicator;
  } else if (isomorphicDefaultTransitionIndicator !== onDefaultTransitionIndicator) {
    isomorphicDefaultTransitionIndicator = null;
    stopIsomorphicDefaultIndicator();
  }
}
export function startIsomorphicDefaultIndicatorIfNeeded() {
  if (!enableDefaultTransitionIndicator) {
    return;
  }
  if (!needsIsomorphicIndicator) {
    return;
  }
  if (isomorphicDefaultTransitionIndicator != null && pendingIsomorphicIndicator === null) {
    try {
      pendingIsomorphicIndicator = isomorphicDefaultTransitionIndicator() || noop;
    } catch (x) {
      pendingIsomorphicIndicator = noop;
      reportGlobalError(x);
    }
  }
}
function stopIsomorphicDefaultIndicator() {
  if (!enableDefaultTransitionIndicator) {
    return;
  }
  if (pendingIsomorphicIndicator !== null) {
    const cleanup = pendingIsomorphicIndicator;
    pendingIsomorphicIndicator = null;
    cleanup();
  }
}
function releaseIsomorphicIndicator() {
  if (--pendingEntangledRoots === 0) {
    stopIsomorphicDefaultIndicator();
  }
}
export function hasOngoingIsomorphicIndicator(): boolean {
  return pendingIsomorphicIndicator !== null;
}
export function retainIsomorphicIndicator(): () => void {
  pendingEntangledRoots++;
  return releaseIsomorphicIndicator;
}
export function markIsomorphicIndicatorHandled(): void {
  needsIsomorphicIndicator = false;
}