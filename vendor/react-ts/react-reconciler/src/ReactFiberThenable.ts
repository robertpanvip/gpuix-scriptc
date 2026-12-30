// @ts-nocheck
import type { Thenable, PendingThenable, FulfilledThenable, RejectedThenable, ReactIOInfo } from "shared/ReactTypes";
import type { LazyComponent as LazyComponentType } from "react/src/ReactLazy";
import type { Fiber } from "./ReactInternalTypes";
import { callLazyInitInDEV } from "./ReactFiberCallUserSpace";
import { getWorkInProgressRoot } from "./ReactFiberWorkLoop";
import ReactSharedInternals from "shared/ReactSharedInternals";
import { enableConditionalUseWarning } from "shared/ReactFeatureFlags";
import noop from "shared/noop";
import { HostRoot } from "./ReactWorkTags";
type ThenableStateDev = {
  didWarnAboutUncachedPromise: boolean;
  thenables: Array<Thenable<any>>;
};
type ThenableStateProd = Array<Thenable<any>>;
export type ThenableState = ThenableStateDev | ThenableStateProd;
function getThenablesFromState(state: ThenableState): Array<Thenable<any>> {
  if (__DEV__) {
    const devState: ThenableStateDev = state as any;
    return devState.thenables;
  } else {
    const prodState = state as any;
    return prodState;
  }
}
export const SuspenseException: unknown = new Error("Suspense Exception: This is not a real error! It's an implementation " + "detail of `use` to interrupt the current render. You must either " + "rethrow it immediately, or move the `use` call outside of the " + "`try/catch` block. Capturing without rethrowing will lead to " + "unexpected behavior.\n\n" + "To handle async errors, wrap your component in an error boundary, or " + "call the promise's `.catch` method and pass the result to `use`.");
export const SuspenseyCommitException: unknown = new Error("Suspense Exception: This is not a real error, and should not leak into " + "userspace. If you're seeing this, it's likely a bug in React.");
export const SuspenseActionException: unknown = new Error("Suspense Exception: This is not a real error! It's an implementation " + "detail of `useActionState` to interrupt the current render. You must either " + "rethrow it immediately, or move the `useActionState` call outside of the " + "`try/catch` block. Capturing without rethrowing will lead to " + "unexpected behavior.\n\n" + "To handle async errors, wrap your component in an error boundary.");
export const noopSuspenseyCommitThenable = {
  then() {
    if (__DEV__) {
      console.error("Internal React error: A listener was unexpectedly attached to a " + "\"noop\" thenable. This is a bug in React. Please file an issue.");
    }
  }
};
export function createThenableState(): ThenableState {
  if (__DEV__) {
    return {
      didWarnAboutUncachedPromise: false,
      thenables: []
    };
  } else {
    return [];
  }
}
export function isThenableResolved(thenable: Thenable<unknown>): boolean {
  const status = thenable.status;
  return status === "fulfilled" || status === "rejected";
}
let lastSuspendedFiber: null | Fiber = null;
let lastSuspendedStack: null | Error = null;
let didIssueUseWarning = false;
export function hasPotentialUseWarnings(): boolean {
  return enableConditionalUseWarning && lastSuspendedFiber !== null;
}
export function clearUseWarnings() {
  lastSuspendedFiber = null;
}
export function trackUsedThenable<T>(thenableState: ThenableState, thenable: Thenable<T>, index: number, fiber: null | Fiber): T {
  if (__DEV__ && ReactSharedInternals.actQueue !== null) {
    ReactSharedInternals.didUsePromise = true;
  }
  const trackedThenables = getThenablesFromState(thenableState);
  const previous = trackedThenables[index];
  if (previous === undefined) {
    trackedThenables.push(thenable);
  } else {
    if (previous !== thenable) {
      if (__DEV__) {
        const thenableStateDev: ThenableStateDev = thenableState as any;
        if (!thenableStateDev.didWarnAboutUncachedPromise) {
          thenableStateDev.didWarnAboutUncachedPromise = true;
          console.error("A component was suspended by an uncached promise. Creating " + "promises inside a Client Component or hook is not yet " + "supported, except via a Suspense-compatible library or framework.");
        }
      }
      thenable.then(noop, noop);
      thenable = previous;
    }
  }
  if (__DEV__ && thenable._debugInfo === undefined && Object.isExtensible(thenable)) {
    const startTime = performance.now();
    const displayName = thenable.displayName;
    const ioInfo: ReactIOInfo = {
      name: typeof displayName === "string" ? displayName : "Promise",
      start: startTime,
      end: startTime,
      value: thenable as any
    };
    thenable._debugInfo = [{
      awaited: ioInfo
    }];
    if (thenable.status !== "fulfilled" && thenable.status !== "rejected") {
      const trackEndTime = () => {
        ioInfo.end = performance.now();
      };
      thenable.then(trackEndTime, trackEndTime);
    }
  }
  switch (thenable.status) {
    case "fulfilled":
      {
        const fulfilledValue: T = thenable.value;
        return fulfilledValue;
      }
    case "rejected":
      {
        const rejectedError = thenable.reason;
        checkIfUseWrappedInAsyncCatch(rejectedError);
        if (rejectedError === undefined && !("reason" in thenable)) {
          throw new Error("A rejected Promise was passed to React without a `reason` property. " + "React threw a generic error from where the Promise was used to assist in identifying the problematic Promise. " + "Make sure that instrumented Promises correctly set the `reason` property when setting `status` to `'rejected'`.");
        }
        throw rejectedError;
      }
    default:
      {
        if (typeof thenable.status === "string") {
          thenable.then(noop, noop);
        } else {
          const root = getWorkInProgressRoot();
          if (root !== null && root.shellSuspendCounter > 100) {
            throw new Error("An unknown Component is an async Client Component. " + "Only Server Components can be async at the moment. " + "This error is often caused by accidentally " + "adding `'use client'` to a module that was originally written " + "for the server.");
          }
          const pendingThenable: PendingThenable<T> = thenable as any;
          pendingThenable.status = "pending";
          pendingThenable.then(fulfilledValue => {
            if (thenable.status === "pending") {
              const fulfilledThenable: FulfilledThenable<T> = thenable as any;
              fulfilledThenable.status = "fulfilled";
              fulfilledThenable.value = fulfilledValue;
            }
          }, (error: unknown) => {
            if (thenable.status === "pending") {
              const rejectedThenable: RejectedThenable<T> = thenable as any;
              rejectedThenable.status = "rejected";
              rejectedThenable.reason = error;
            }
          });
        }
        switch ((thenable as Thenable<T>).status) {
          case "fulfilled":
            {
              const fulfilledThenable: FulfilledThenable<T> = thenable as any;
              return fulfilledThenable.value;
            }
          case "rejected":
            {
              const rejectedThenable: RejectedThenable<T> = thenable as any;
              const rejectedError = rejectedThenable.reason;
              checkIfUseWrappedInAsyncCatch(rejectedError);
              throw rejectedError;
            }
        }
        suspendedThenable = thenable;
        if (__DEV__) {
          needsToResetSuspendedThenableDEV = true;
          if (enableConditionalUseWarning && !didIssueUseWarning && fiber !== null && fiber.alternate === null) {
            lastSuspendedFiber = fiber;
            lastSuspendedStack = new Error("This library called use() to suspend in a previous render but " + "did not call use() when it finished. This indicates an incorrect use of use(). " + "Learn more: https://react.dev/warnings/conditional-use-of-use");
          }
        }
        throw SuspenseException;
      }
  }
}
export function suspendCommit(): void {
  suspendedThenable = noopSuspenseyCommitThenable;
  throw SuspenseyCommitException;
}
export function resolveLazy<T>(lazyType: LazyComponentType<T, any>): T {
  try {
    if (__DEV__) {
      return callLazyInitInDEV(lazyType);
    }
    const payload = lazyType._payload;
    const init = lazyType._init;
    return init(payload);
  } catch (x) {
    if (x !== null && typeof x === "object" && typeof x.then === "function") {
      suspendedThenable = x;
      if (__DEV__) {
        needsToResetSuspendedThenableDEV = true;
      }
      throw SuspenseException;
    }
    throw x;
  }
}
let suspendedThenable: Thenable<any> | null = null;
let needsToResetSuspendedThenableDEV = false;
export function getSuspendedThenable(): Thenable<unknown> {
  if (suspendedThenable === null) {
    throw new Error("Expected a suspended thenable. This is a bug in React. Please file " + "an issue.");
  }
  const thenable = suspendedThenable;
  suspendedThenable = null;
  if (__DEV__) {
    needsToResetSuspendedThenableDEV = false;
  }
  return thenable;
}
export function checkIfUseWrappedInTryCatch(): boolean {
  if (__DEV__) {
    if (needsToResetSuspendedThenableDEV) {
      needsToResetSuspendedThenableDEV = false;
      return true;
    }
  }
  return false;
}
export function checkIfUseWrappedInAsyncCatch(rejectedReason: any) {
  if (rejectedReason === SuspenseException || rejectedReason === SuspenseActionException) {
    throw new Error("Hooks are not supported inside an async component. This " + "error is often caused by accidentally adding `'use client'` " + "to a module that was originally written for the server.");
  }
}
function areSameKeyPath(a: Fiber, b: Fiber): boolean {
  if (a === b) {
    return true;
  }
  if (a.tag !== b.tag || a.type !== b.type || a.key !== b.key || a.index !== b.index) {
    return false;
  }
  if (a.tag === HostRoot && a.stateNode !== b.stateNode) {
    return false;
  }
  if (a.return === null || b.return === null) {
    return false;
  }
  return areSameKeyPath(a.return, b.return);
}
export function checkIfUseWasUsedBefore(unsuspendedFiber: Fiber, thenableState: null | ThenableState): void {
  if (__DEV__ && enableConditionalUseWarning) {
    if (lastSuspendedFiber !== null && areSameKeyPath(lastSuspendedFiber, unsuspendedFiber)) {
      if (thenableState !== null) {
        lastSuspendedFiber = null;
        lastSuspendedStack = null;
      } else {
        if (lastSuspendedStack !== null && !didIssueUseWarning) {
          didIssueUseWarning = true;
          console["error"](lastSuspendedStack);
        }
        lastSuspendedFiber = null;
        lastSuspendedStack = null;
      }
    }
  }
}