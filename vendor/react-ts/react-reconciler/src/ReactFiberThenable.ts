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
  thenables: Array<Thenable<unknown>>;
};
type ThenableStateProd = Array<Thenable<unknown>>;
export type ThenableState = ThenableStateDev | ThenableStateProd;
function getThenablesFromState(state: ThenableState): Array<Thenable<unknown>> {
  {
    const prodState = state as unknown;
    return (prodState as Thenable<unknown>[]);
  }
}
export const SuspenseException: unknown = new Error("Suspense Exception: This is not a real error! It's an implementation " + "detail of `use` to interrupt the current render. You must either " + "rethrow it immediately, or move the `use` call outside of the " + "`try/catch` block. Capturing without rethrowing will lead to " + "unexpected behavior.\n\n" + "To handle async errors, wrap your component in an error boundary, or " + "call the promise's `.catch` method and pass the result to `use`.");
export const SuspenseyCommitException: unknown = new Error("Suspense Exception: This is not a real error, and should not leak into " + "userspace. If you're seeing this, it's likely a bug in React.");
export const SuspenseActionException: unknown = new Error("Suspense Exception: This is not a real error! It's an implementation " + "detail of `useActionState` to interrupt the current render. You must either " + "rethrow it immediately, or move the `useActionState` call outside of the " + "`try/catch` block. Capturing without rethrowing will lead to " + "unexpected behavior.\n\n" + "To handle async errors, wrap your component in an error boundary.");
export const noopSuspenseyCommitThenable = {
  then() {
    
  }
};
export function createThenableState(): ThenableState {
  {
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
  
  const trackedThenables = getThenablesFromState(thenableState);
  const previous: unknown = trackedThenables[index];
  if (previous === undefined) {
    trackedThenables.push(thenable);
  } else {
    if (previous !== (thenable as unknown)) {
      
      (thenable as { then: (...args: Array<unknown>) => unknown }).then(noop, noop);
      thenable = (previous as Thenable<T>);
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
          (thenable as unknown as { then: (...args: Array<unknown>) => unknown }).then(noop, noop);
        } else {
          const root = getWorkInProgressRoot();
          if (root !== null && root.shellSuspendCounter > 100) {
            throw new Error("An unknown Component is an async Client Component. " + "Only Server Components can be async at the moment. " + "This error is often caused by accidentally " + "adding `'use client'` to a module that was originally written " + "for the server.");
          }
          const pendingThenable: PendingThenable<T> = thenable as unknown as PendingThenable<T>;
          pendingThenable.status = "pending";
          (pendingThenable as unknown as { then: (...args: Array<unknown>) => unknown }).then((fulfilledValue: unknown) => {
            if ((thenable.status as unknown as string) === "pending") {
              const fulfilledThenable: FulfilledThenable<T> = thenable as unknown as FulfilledThenable<T>;
              fulfilledThenable.status = "fulfilled";
              fulfilledThenable.value = (fulfilledValue as T);
            }
          }, (error: unknown) => {
            if ((thenable.status as unknown as string) === "pending") {
              const rejectedThenable: RejectedThenable<T> = thenable as unknown as RejectedThenable<T>;
              rejectedThenable.status = "rejected";
              rejectedThenable.reason = error;
            }
          });
        }
        switch ((thenable as Thenable<T>).status) {
          case "fulfilled":
            {
              const fulfilledThenable: FulfilledThenable<T> = thenable as unknown as FulfilledThenable<T>;
              return fulfilledThenable.value;
            }
          case "rejected":
            {
              const rejectedThenable: RejectedThenable<T> = thenable as unknown as RejectedThenable<T>;
              const rejectedError = rejectedThenable.reason;
              checkIfUseWrappedInAsyncCatch(rejectedError);
              throw rejectedError;
            }
        }
        suspendedThenable = thenable;
        
        throw SuspenseException;
      }
  }
}
export function suspendCommit(): void {
  suspendedThenable = (noopSuspenseyCommitThenable as Thenable<unknown> | null);
  throw SuspenseyCommitException;
}
export function resolveLazy<T>(lazyType: LazyComponentType<T, unknown>): T {
  try {
    
    const payload = lazyType._payload;
    const init = lazyType._init;
    return init(payload);
  } catch (x) {
    if (x !== null && typeof x === "object" && typeof (x as Record<string | symbol, unknown>).then === "function") {
      suspendedThenable = x as Thenable<unknown>;
      
      throw SuspenseException;
    }
    throw x;
  }
}
let suspendedThenable: Thenable<unknown> | null = null;
let needsToResetSuspendedThenableDEV = false;
export function getSuspendedThenable(): Thenable<unknown> {
  if (suspendedThenable === null) {
    throw new Error("Expected a suspended thenable. This is a bug in React. Please file " + "an issue.");
  }
  const thenable = suspendedThenable;
  suspendedThenable = null;
  
  return thenable;
}
export function checkIfUseWrappedInTryCatch(): boolean {
  
  return false;
}
export function checkIfUseWrappedInAsyncCatch(rejectedReason: unknown) {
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
  
}