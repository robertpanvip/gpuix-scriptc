import type { ReactContext } from "shared/ReactTypes";
import type { Fiber, FiberRoot } from "./ReactInternalTypes";
import type { Lanes } from "./ReactFiberLane";
import type { ActivityState } from "./ReactFiberActivityComponent";
import type { SuspenseState, SuspenseListRenderState, RetryQueue } from "./ReactFiberSuspenseComponent";
import type { OffscreenQueue } from "./ReactFiberOffscreenComponent";
import type { TracingMarkerInstance } from "./ReactFiberTracingMarkerComponent";
import { ClassComponent, HostRoot, HostComponent, HostHoistable, HostSingleton, HostPortal, ContextProvider, ActivityComponent, SuspenseComponent, SuspenseListComponent, OffscreenComponent, LegacyHiddenComponent, TracingMarkerComponent } from "./ReactWorkTags";
import { DidCapture, NoFlags, ShouldCapture, Update } from "./ReactFiberFlags";
import { NoMode, ProfileMode } from "./ReactTypeOfMode";
import { enableProfilerTimer, enableTransitionTracing } from "shared/ReactFeatureFlags";
import { popHostContainer, popHostContext } from "./ReactFiberHostContext";
import { popSuspenseListContext, popSuspenseHandler, getSuspenseHandler } from "./ReactFiberSuspenseContext";
import { popHiddenContext } from "./ReactFiberHiddenContext";
import { resetHydrationState } from "./ReactFiberHydrationContext";
import { isContextProvider as isLegacyContextProvider, popContext as popLegacyContext, popTopLevelContextObject as popTopLevelLegacyContextObject } from "./ReactFiberLegacyContext";
import { popProvider } from "./ReactFiberNewContext";
import { transferActualDuration } from "./ReactProfilerTimer";
import { popTreeContext } from "./ReactFiberTreeContext";
import { popRootTransition, popTransition } from "./ReactFiberTransition";
import { popMarkerInstance, popRootMarkerInstance } from "./ReactFiberTracingMarkerComponent";
function transferRetryQueueToCapturingBoundary(unwoundBoundary: Fiber): void {
  const retryQueue: RetryQueue | null = unwoundBoundary.updateQueue as RetryQueue | null;
  if (retryQueue === null) {
    return;
  }
  const capturingBoundary = getSuspenseHandler();
  if (capturingBoundary === null || (capturingBoundary.flags & ShouldCapture) === NoFlags) {
    return;
  }
  let capturingRetryQueue: RetryQueue | null;
  if (capturingBoundary.tag === OffscreenComponent) {
    const offscreenQueue: OffscreenQueue | null = capturingBoundary.updateQueue as OffscreenQueue | null;
    if (offscreenQueue === null) {
      capturingRetryQueue = new Set();
      const newOffscreenQueue: OffscreenQueue = {
        transitions: null,
        markerInstances: null,
        retryQueue: capturingRetryQueue
      };
      capturingBoundary.updateQueue = newOffscreenQueue;
    } else {
      capturingRetryQueue = offscreenQueue.retryQueue;
      if (capturingRetryQueue === null) {
        capturingRetryQueue = new Set();
        offscreenQueue.retryQueue = capturingRetryQueue;
      }
    }
  } else {
    capturingRetryQueue = capturingBoundary.updateQueue as RetryQueue | null;
    if (capturingRetryQueue === null) {
      capturingRetryQueue = new Set();
      capturingBoundary.updateQueue = capturingRetryQueue;
    }
  }
  const targetRetryQueue = capturingRetryQueue;
  retryQueue.forEach(wakeable => {
    targetRetryQueue.add(wakeable);
  });
}
function unwindWork(current: Fiber | null, workInProgress: Fiber, renderLanes: Lanes): Fiber | null {
  popTreeContext(workInProgress);
  switch (workInProgress.tag) {
    case ClassComponent:
      {
        const Component = workInProgress.type;
        if (isLegacyContextProvider(Component as Function)) {
          popLegacyContext(workInProgress);
        }
        const flags = workInProgress.flags;
        if (flags & ShouldCapture) {
          workInProgress.flags = flags & ~ShouldCapture | DidCapture;
          if (enableProfilerTimer && (workInProgress.mode & ProfileMode) !== NoMode) {
            transferActualDuration(workInProgress);
          }
          return workInProgress;
        }
        return null;
      }
    case HostRoot:
      {
        const root: FiberRoot = workInProgress.stateNode as FiberRoot;
        if (enableTransitionTracing) {
          popRootMarkerInstance(workInProgress);
        }
        popRootTransition(workInProgress, root, renderLanes);
        popHostContainer(workInProgress);
        popTopLevelLegacyContextObject(workInProgress);
        const flags = workInProgress.flags;
        if ((flags & ShouldCapture) !== NoFlags && (flags & DidCapture) === NoFlags) {
          workInProgress.flags = flags & ~ShouldCapture | DidCapture;
          return workInProgress;
        }
        return null;
      }
    case HostHoistable:
    case HostSingleton:
    case HostComponent:
      {
        popHostContext(workInProgress);
        return null;
      }
    case ActivityComponent:
      {
        const activityState: null | ActivityState = workInProgress.memoizedState as ActivityState | null;
        if (activityState !== null) {
          popSuspenseHandler(workInProgress);
          if (workInProgress.alternate === null) {
            throw new Error("Threw in newly mounted dehydrated component. This is likely a bug in " + "React. Please file an issue.");
          }
          resetHydrationState();
        }
        const flags = workInProgress.flags;
        if (flags & ShouldCapture) {
          workInProgress.flags = flags & ~ShouldCapture | DidCapture;
          if (enableProfilerTimer && (workInProgress.mode & ProfileMode) !== NoMode) {
            transferActualDuration(workInProgress);
          }
          return workInProgress;
        }
        return null;
      }
    case SuspenseComponent:
      {
        popSuspenseHandler(workInProgress);
        const suspenseState: null | SuspenseState = workInProgress.memoizedState as SuspenseState | null;
        if (suspenseState !== null && suspenseState.dehydrated !== null) {
          if (workInProgress.alternate === null) {
            throw new Error("Threw in newly mounted dehydrated component. This is likely a bug in " + "React. Please file an issue.");
          }
          resetHydrationState();
        }
        const flags = workInProgress.flags;
        if (flags & ShouldCapture) {
          workInProgress.flags = flags & ~ShouldCapture | DidCapture;
          if (enableProfilerTimer && (workInProgress.mode & ProfileMode) !== NoMode) {
            transferActualDuration(workInProgress);
          }
          return workInProgress;
        }
        transferRetryQueueToCapturingBoundary(workInProgress);
        return null;
      }
    case SuspenseListComponent:
      {
        popSuspenseListContext(workInProgress);
        const flags = workInProgress.flags;
        if (flags & ShouldCapture) {
          workInProgress.flags = flags & ~ShouldCapture | DidCapture;
          const renderState: null | SuspenseListRenderState = workInProgress.memoizedState as SuspenseListRenderState | null;
          if (renderState !== null) {
            renderState.rendering = null;
            renderState.tail = null;
          }
          workInProgress.flags |= Update;
          return workInProgress;
        }
        return null;
      }
    case HostPortal:
      popHostContainer(workInProgress);
      return null;
    case ContextProvider:
      const context: ReactContext<unknown> = workInProgress.type as ReactContext<unknown>;
      popProvider(context, workInProgress);
      return null;
    case OffscreenComponent:
    case LegacyHiddenComponent:
      {
        popSuspenseHandler(workInProgress);
        popHiddenContext(workInProgress);
        popTransition(workInProgress, current);
        const flags = workInProgress.flags;
        if (flags & ShouldCapture) {
          workInProgress.flags = flags & ~ShouldCapture | DidCapture;
          if (enableProfilerTimer && (workInProgress.mode & ProfileMode) !== NoMode) {
            transferActualDuration(workInProgress);
          }
          return workInProgress;
        }
        return null;
      }
    case TracingMarkerComponent:
      if (enableTransitionTracing) {
        if (workInProgress.stateNode !== null) {
          popMarkerInstance(workInProgress);
        }
      }
      return null;
    default:
      return null;
  }
}
function unwindInterruptedWork(current: Fiber | null, interruptedWork: Fiber, renderLanes: Lanes) {
  popTreeContext(interruptedWork);
  switch (interruptedWork.tag) {
    case ClassComponent:
      {
        const childContextTypes = (interruptedWork.type as { childContextTypes?: unknown }).childContextTypes;
        if (childContextTypes !== null && childContextTypes !== undefined) {
          popLegacyContext(interruptedWork);
        }
        break;
      }
    case HostRoot:
      {
        const root: FiberRoot = interruptedWork.stateNode as FiberRoot;
        if (enableTransitionTracing) {
          popRootMarkerInstance(interruptedWork);
        }
        popRootTransition(interruptedWork, root, renderLanes);
        popHostContainer(interruptedWork);
        popTopLevelLegacyContextObject(interruptedWork);
        break;
      }
    case HostHoistable:
    case HostSingleton:
    case HostComponent:
      {
        popHostContext(interruptedWork);
        break;
      }
    case HostPortal:
      popHostContainer(interruptedWork);
      break;
    case ActivityComponent:
      {
        if (interruptedWork.memoizedState !== null) {
          popSuspenseHandler(interruptedWork);
        }
        break;
      }
    case SuspenseComponent:
      popSuspenseHandler(interruptedWork);
      break;
    case SuspenseListComponent:
      popSuspenseListContext(interruptedWork);
      break;
    case ContextProvider:
      const context: ReactContext<unknown> = interruptedWork.type as ReactContext<unknown>;
      popProvider(context, interruptedWork);
      break;
    case OffscreenComponent:
    case LegacyHiddenComponent:
      popSuspenseHandler(interruptedWork);
      popHiddenContext(interruptedWork);
      popTransition(interruptedWork, current);
      break;
    case TracingMarkerComponent:
      if (enableTransitionTracing) {
        const instance: TracingMarkerInstance | null = interruptedWork.stateNode as TracingMarkerInstance | null;
        if (instance !== null) {
          popMarkerInstance(interruptedWork);
        }
      }
      break;
    default:
      break;
  }
}
export { unwindWork, unwindInterruptedWork };