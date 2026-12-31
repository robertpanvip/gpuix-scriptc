import type { Fiber, FiberRoot } from "./ReactInternalTypes";
import type { Thenable, GestureProvider, GestureOptions } from "shared/ReactTypes";
import { NoLane, type Lanes } from "./ReactFiberLane";
import type { StackCursor } from "./ReactFiberStack";
import type { Transition } from "react/src/ReactStartTransition";
import type { ScheduledGesture } from "./ReactFiberGestureScheduler";
import { enableTransitionTracing, enableViewTransition, enableGestureTransition } from "shared/ReactFeatureFlags";
import { createCursor, push, pop } from "./ReactFiberStack";
import { getWorkInProgressTransitions, markTransitionStarted } from "./ReactFiberWorkLoop";
import { queueTransitionTypes, entangleAsyncTransitionTypes, entangledTransitionTypes } from "./ReactFiberTransitionTypes";
import ReactSharedInternals from "shared/ReactSharedInternals";
import { entangleAsyncAction, peekEntangledActionLane } from "./ReactFiberAsyncAction";
import { startAsyncTransitionTimer } from "./ReactProfilerTimer";
import { firstScheduledRoot } from "./ReactFiberRootScheduler";
import { startScheduledGesture, cancelScheduledGesture } from "./ReactFiberGestureScheduler";
export const NoTransition = null;
const prevOnStartTransitionFinish = ReactSharedInternals.S;
ReactSharedInternals.S = function onStartTransitionFinishForReconciler(transition: Transition, returnValue: unknown) {
  markTransitionStarted();
  if (typeof returnValue === "object" && returnValue !== null && typeof (returnValue as Record<string | symbol, unknown>).then === "function") {
    startAsyncTransitionTimer();
    const thenable: Thenable<unknown> = returnValue as Thenable<unknown>;
    entangleAsyncAction(transition, thenable);
  }
  if (enableViewTransition) {
    if (entangledTransitionTypes !== null) {
      let root = firstScheduledRoot;
      while (root !== null) {
        queueTransitionTypes(root, entangledTransitionTypes);
        root = root.next;
      }
    }
    const transitionTypes = transition.types;
    if (transitionTypes !== null) {
      let root = firstScheduledRoot;
      while (root !== null) {
        queueTransitionTypes(root, transitionTypes);
        root = root.next;
      }
      if (peekEntangledActionLane() !== NoLane) {
        entangleAsyncTransitionTypes(transitionTypes);
      }
    }
  }
  if (prevOnStartTransitionFinish !== null) {
    prevOnStartTransitionFinish(transition, returnValue);
  }
};
function chainGestureCancellation(root: FiberRoot, scheduledGesture: ScheduledGesture, prevCancel: null | (() => void)): () => void {
  return function cancelGesture(): void {
    if (scheduledGesture !== null) {
      cancelScheduledGesture(root, scheduledGesture);
    }
    if (prevCancel !== null) {
      prevCancel();
    }
  };
}
if (enableGestureTransition) {
  const prevOnStartGestureTransitionFinish = ReactSharedInternals.G;
  ReactSharedInternals.G = function onStartGestureTransitionFinishForReconciler(transition: Transition, provider: GestureProvider, options: GestureOptions | null | undefined): () => void {
    let cancel: (() => void) | null = null;
    if (prevOnStartGestureTransitionFinish !== null) {
      cancel = prevOnStartGestureTransitionFinish(transition, provider, options) as unknown as (() => void) | null;
    }
    let root = firstScheduledRoot;
    while (root !== null) {
      const scheduledGesture = startScheduledGesture(root, provider as unknown as null, options, transition.types as unknown as null);
      if (scheduledGesture !== null) {
        cancel = chainGestureCancellation(root, scheduledGesture, cancel as (() => void) | null);
      }
      root = root.next;
    }
    if (cancel !== null) {
      return cancel;
    }
    return function cancelGesture(): void {};
  } as unknown as onStartGestureTransitionFinish;
}
export function requestCurrentTransition(): Transition | null {
  return ReactSharedInternals.T;
}
const transitionStack: StackCursor<Array<Transition> | null> = createCursor<Array<Transition> | null>(null);
export function pushRootTransition(workInProgress: Fiber, root: FiberRoot, renderLanes: Lanes) {
  if (enableTransitionTracing) {
    const rootTransitions = getWorkInProgressTransitions();
    push(transitionStack, rootTransitions, workInProgress);
  }
}
export function popRootTransition(workInProgress: Fiber, root: FiberRoot, renderLanes: Lanes) {
  if (enableTransitionTracing) {
    pop(transitionStack, workInProgress);
  }
}
export function pushTransition(offscreenWorkInProgress: Fiber, newTransitions: Array<Transition> | null): void {
  if (enableTransitionTracing) {
    if (transitionStack.current === null) {
      push(transitionStack, newTransitions, offscreenWorkInProgress);
    } else if (newTransitions === null) {
      push(transitionStack, transitionStack.current, offscreenWorkInProgress);
    } else {
      push(transitionStack, transitionStack.current.concat(newTransitions), offscreenWorkInProgress);
    }
  }
}
export function popTransition(workInProgress: Fiber, current: Fiber | null) {
  if (current !== null) {
    if (enableTransitionTracing) {
      pop(transitionStack, workInProgress);
    }
  }
}
export function getPendingTransitions(): Array<Transition> | null {
  if (!enableTransitionTracing) {
    return null;
  }
  return transitionStack.current;
}