import type { TransitionTracingCallbacks, Fiber, FiberRoot } from "./ReactInternalTypes";
import type { Transition } from "react/src/ReactStartTransition";
import type { OffscreenInstance } from "./ReactFiberOffscreenComponent";
import type { StackCursor } from "./ReactFiberStack";
import { enableTransitionTracing } from "shared/ReactFeatureFlags";
import { createCursor, push, pop } from "./ReactFiberStack";
import { getWorkInProgressTransitions } from "./ReactFiberWorkLoop";
export type SuspenseInfo = {
  name: string | null;
};
export type PendingTransitionCallbacks = {
  transitionStart: Array<Transition> | null;
  transitionProgress: Map<Transition, PendingBoundaries> | null;
  transitionComplete: Array<Transition> | null;
  markerProgress: Map<string, {
    pendingBoundaries: PendingBoundaries;
    transitions: Set<Transition>;
  }> | null;
  markerIncomplete: Map<string, {
    aborts: Array<TransitionAbort>;
    transitions: Set<Transition>;
  }> | null;
  markerComplete: Map<string, Set<Transition>> | null;
};
export type TracingMarkerInstance = {
  tag?: TracingMarkerTag;
  transitions: Set<Transition> | null;
  pendingBoundaries: PendingBoundaries | null;
  aborts: Array<TransitionAbort> | null;
  name: string | null;
};
export type TransitionAbort = {
  reason: "error" | "unknown" | "marker" | "suspense";
  name?: string | null;
};
export const TransitionRoot = 0;
export const TransitionTracingMarker = 1;
export type TracingMarkerTag = 0 | 1;
export type PendingBoundaries = Map<OffscreenInstance, SuspenseInfo>;
export function processTransitionCallbacks(pendingTransitions: PendingTransitionCallbacks, endTime: number, callbacks: TransitionTracingCallbacks): void {
  if (enableTransitionTracing) {
    if (pendingTransitions !== null) {
      const transitionStart = pendingTransitions.transitionStart;
      const onTransitionStart = callbacks.onTransitionStart;
      if (transitionStart !== null && onTransitionStart != null) {
        transitionStart.forEach(transition => {
          if (transition.name != null) {
            onTransitionStart(transition.name, transition.startTime);
          }
        });
      }
      const markerProgress = pendingTransitions.markerProgress;
      const onMarkerProgress = callbacks.onMarkerProgress;
      if (onMarkerProgress != null && markerProgress !== null) {
        markerProgress.forEach((markerInstance, markerName) => {
          if (markerInstance.transitions !== null) {
            const pending = markerInstance.pendingBoundaries !== null ? Array.from(markerInstance.pendingBoundaries.values()) : [];
            markerInstance.transitions.forEach(transition => {
              if (transition.name != null) {
                onMarkerProgress(transition.name, markerName, transition.startTime, endTime, pending);
              }
            });
          }
        });
      }
      const markerComplete = pendingTransitions.markerComplete;
      const onMarkerComplete = callbacks.onMarkerComplete;
      if (markerComplete !== null && onMarkerComplete != null) {
        markerComplete.forEach((transitions, markerName) => {
          transitions.forEach(transition => {
            if (transition.name != null) {
              onMarkerComplete(transition.name, markerName, transition.startTime, endTime);
            }
          });
        });
      }
      const markerIncomplete = pendingTransitions.markerIncomplete;
      const onMarkerIncomplete = callbacks.onMarkerIncomplete;
      if (onMarkerIncomplete != null && markerIncomplete !== null) {
        markerIncomplete.forEach(({
          transitions,
          aborts
        }, markerName) => {
          transitions.forEach(transition => {
            const filteredAborts: Array<unknown> = [];
            aborts.forEach(abort => {
              switch (abort.reason) {
                case "marker":
                  {
                    filteredAborts.push({
                      type: "marker",
                      name: abort.name,
                      endTime
                    });
                    break;
                  }
                case "suspense":
                  {
                    filteredAborts.push({
                      type: "suspense",
                      name: abort.name,
                      endTime
                    });
                    break;
                  }
                default:
                  {
                    break;
                  }
              }
            });
            if (filteredAborts.length > 0) {
              if (transition.name != null) {
                onMarkerIncomplete(transition.name, markerName, transition.startTime, filteredAborts as Array<{ type: string; name?: string | null | undefined; endTime: number }>);
              }
            }
          });
        });
      }
      const transitionProgress = pendingTransitions.transitionProgress;
      const onTransitionProgress = callbacks.onTransitionProgress;
      if (onTransitionProgress != null && transitionProgress !== null) {
        transitionProgress.forEach((pending, transition) => {
          if (transition.name != null) {
            onTransitionProgress(transition.name, transition.startTime, endTime, Array.from(pending.values()));
          }
        });
      }
      const transitionComplete = pendingTransitions.transitionComplete;
      const onTransitionComplete = callbacks.onTransitionComplete;
      if (transitionComplete !== null && onTransitionComplete != null) {
        transitionComplete.forEach(transition => {
          if (transition.name != null) {
            onTransitionComplete(transition.name, transition.startTime, endTime);
          }
        });
      }
    }
  }
}
const markerInstanceStack: StackCursor<Array<TracingMarkerInstance> | null> = createCursor<Array<TracingMarkerInstance> | null>(null);
export function pushRootMarkerInstance(workInProgress: Fiber): void {
  if (enableTransitionTracing) {
    const transitions = getWorkInProgressTransitions();
    const root: FiberRoot = (workInProgress.stateNode as FiberRoot);
    if (transitions !== null) {
      transitions.forEach(transition => {
        if (!root.incompleteTransitions.has(transition)) {
          const markerInstance: TracingMarkerInstance = {
            tag: TransitionRoot,
            transitions: new Set([transition]),
            pendingBoundaries: null,
            aborts: null,
            name: null
          };
          root.incompleteTransitions.set(transition, markerInstance);
        }
      });
    }
    const markerInstances: Array<TracingMarkerInstance> = [];
    root.incompleteTransitions.forEach(markerInstance => {
      markerInstances.push(markerInstance);
    });
    push(markerInstanceStack, markerInstances, workInProgress);
  }
}
export function popRootMarkerInstance(workInProgress: Fiber) {
  if (enableTransitionTracing) {
    pop(markerInstanceStack, workInProgress);
  }
}
export function pushMarkerInstance(workInProgress: Fiber, markerInstance: TracingMarkerInstance): void {
  if (enableTransitionTracing) {
    if (markerInstanceStack.current === null) {
      push(markerInstanceStack, [markerInstance], workInProgress);
    } else {
      push(markerInstanceStack, markerInstanceStack.current.concat(markerInstance), workInProgress);
    }
  }
}
export function popMarkerInstance(workInProgress: Fiber): void {
  if (enableTransitionTracing) {
    pop(markerInstanceStack, workInProgress);
  }
}
export function getMarkerInstances(): Array<TracingMarkerInstance> | null {
  if (enableTransitionTracing) {
    return markerInstanceStack.current;
  }
  return null;
}