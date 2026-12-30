// @ts-nocheck
import type { Fiber, FiberRoot } from "./ReactInternalTypes";
import type { Lane, Lanes } from "./ReactFiberLane";
import type { CapturedValue } from "./ReactCapturedValue";
import type { Update } from "./ReactFiberClassUpdateQueue";
import type { Wakeable } from "shared/ReactTypes";
import type { OffscreenQueue, OffscreenState } from "./ReactFiberOffscreenComponent";
import type { RetryQueue } from "./ReactFiberSuspenseComponent";
import getComponentNameFromFiber from "react-reconciler/src/getComponentNameFromFiber";
import { ClassComponent, HostRoot, ActivityComponent, SuspenseComponent, OffscreenComponent, SuspenseListComponent } from "./ReactWorkTags";
import { DidCapture, Incomplete, NoFlags, ShouldCapture, ForceClientRender, ScheduleRetry } from "./ReactFiberFlags";
import { enableUpdaterTracking } from "shared/ReactFeatureFlags";
import { createCapturedValueAtFiber } from "./ReactCapturedValue";
import { enqueueCapturedUpdate, createUpdate, CaptureUpdate } from "./ReactFiberClassUpdateQueue";
import { markFailedErrorBoundaryForHotReloading } from "./ReactFiberHotReloading";
import { getShellBoundary, getSuspenseHandler } from "./ReactFiberSuspenseContext";
import { renderDidError, queueConcurrentError, renderDidSuspendDelayIfPossible, markLegacyErrorBoundaryAsFailed, isAlreadyFailedLegacyErrorBoundary, attachPingListener, restorePendingUpdaters, renderDidSuspend } from "./ReactFiberWorkLoop";
import { logUncaughtError, logCaughtError } from "./ReactFiberErrorLogger";
import { isDevToolsPresent } from "./ReactFiberDevToolsHook";
import { SyncLane, includesSomeLane, mergeLanes, pickArbitraryLane } from "./ReactFiberLane";
import { getIsHydrating, markDidThrowWhileHydratingDEV, queueHydrationError, HydrationMismatchException } from "./ReactFiberHydrationContext";
import { noopSuspenseyCommitThenable } from "./ReactFiberThenable";
import { runWithFiberInDEV } from "./ReactCurrentFiber";
import { callComponentDidCatchInDEV } from "./ReactFiberCallUserSpace";
function createRootErrorUpdate(root: FiberRoot, errorInfo: CapturedValue<unknown>, lane: Lane): Update<unknown> {
  const update = createUpdate(lane);
  update.tag = CaptureUpdate;
  update.payload = {
    element: null
  };
  update.callback = () => {
    if (__DEV__) {
      runWithFiberInDEV(errorInfo.source, logUncaughtError, root, errorInfo);
    } else {
      logUncaughtError(root, errorInfo);
    }
  };
  return update;
}
function createClassErrorUpdate(lane: Lane): Update<unknown> {
  const update = createUpdate(lane);
  update.tag = CaptureUpdate;
  return update;
}
function initializeClassErrorUpdate(update: Update<unknown>, root: FiberRoot, fiber: Fiber, errorInfo: CapturedValue<unknown>): void {
  const getDerivedStateFromError = fiber.type.getDerivedStateFromError;
  if (typeof getDerivedStateFromError === "function") {
    const error = errorInfo.value;
    update.payload = () => {
      return getDerivedStateFromError(error);
    };
    update.callback = () => {
      if (__DEV__) {
        markFailedErrorBoundaryForHotReloading(fiber);
      }
      if (__DEV__) {
        runWithFiberInDEV(errorInfo.source, logCaughtError, root, fiber, errorInfo);
      } else {
        logCaughtError(root, fiber, errorInfo);
      }
    };
  }
  const inst = fiber.stateNode;
  if (inst !== null && typeof inst.componentDidCatch === "function") {
    update.callback = function callback() {
      if (__DEV__) {
        markFailedErrorBoundaryForHotReloading(fiber);
      }
      if (__DEV__) {
        runWithFiberInDEV(errorInfo.source, logCaughtError, root, fiber, errorInfo);
      } else {
        logCaughtError(root, fiber, errorInfo);
      }
      if (typeof getDerivedStateFromError !== "function") {
        markLegacyErrorBoundaryAsFailed(this);
      }
      if (__DEV__) {
        callComponentDidCatchInDEV(this, errorInfo);
      } else {
        const error = errorInfo.value;
        const stack = errorInfo.stack;
        this.componentDidCatch(error, {
          componentStack: stack !== null ? stack : ""
        });
      }
      if (__DEV__) {
        if (typeof getDerivedStateFromError !== "function") {
          if (!includesSomeLane(fiber.lanes, SyncLane as Lane)) {
            console.error("%s: Error boundaries should implement getDerivedStateFromError(). " + "In that method, return a state update to display an error message or fallback UI.", getComponentNameFromFiber(fiber) || "Unknown");
          }
        }
      }
    };
  }
}
function markSuspenseBoundaryShouldCapture(suspenseBoundary: Fiber, rootRenderLanes: Lanes): void {
  suspenseBoundary.flags |= ShouldCapture;
  suspenseBoundary.lanes = rootRenderLanes;
}
function throwException(root: FiberRoot, returnFiber: Fiber | null, sourceFiber: Fiber, value: unknown, rootRenderLanes: Lanes): boolean {
  sourceFiber.flags |= Incomplete;
  if (enableUpdaterTracking) {
    if (isDevToolsPresent) {
      restorePendingUpdaters(root, rootRenderLanes);
    }
  }
  if (value !== null && typeof value === "object") {
    if (typeof value.then === "function") {
      const wakeable: Wakeable = value as any;
      if (__DEV__) {
        if (getIsHydrating()) {
          markDidThrowWhileHydratingDEV();
        }
      }
      const suspenseBoundary = getSuspenseHandler();
      if (suspenseBoundary !== null) {
        switch (suspenseBoundary.tag) {
          case ActivityComponent:
          case SuspenseComponent:
          case SuspenseListComponent:
            {
              if (getShellBoundary() === null) {
                renderDidSuspendDelayIfPossible();
              } else {
                const current = suspenseBoundary.alternate;
                if (current === null) {
                  renderDidSuspend();
                }
              }
              suspenseBoundary.flags &= ~ForceClientRender;
              markSuspenseBoundaryShouldCapture(suspenseBoundary, rootRenderLanes);
              const isSuspenseyResource = wakeable === noopSuspenseyCommitThenable;
              if (isSuspenseyResource) {
                suspenseBoundary.flags |= ScheduleRetry;
              } else {
                const retryQueue: RetryQueue | null = suspenseBoundary.updateQueue as any;
                if (retryQueue === null) {
                  suspenseBoundary.updateQueue = new Set([wakeable]);
                } else {
                  retryQueue.add(wakeable);
                }
                attachPingListener(root, wakeable, rootRenderLanes);
              }
              return false;
            }
          case OffscreenComponent:
            {
              suspenseBoundary.flags |= ShouldCapture;
              const isSuspenseyResource = wakeable === noopSuspenseyCommitThenable;
              if (isSuspenseyResource) {
                suspenseBoundary.flags |= ScheduleRetry;
              } else {
                const offscreenQueue: OffscreenQueue | null = suspenseBoundary.updateQueue as any;
                if (offscreenQueue === null) {
                  const newOffscreenQueue: OffscreenQueue = {
                    transitions: null,
                    markerInstances: null,
                    retryQueue: new Set([wakeable])
                  };
                  suspenseBoundary.updateQueue = newOffscreenQueue;
                } else {
                  const retryQueue = offscreenQueue.retryQueue;
                  if (retryQueue === null) {
                    offscreenQueue.retryQueue = new Set([wakeable]);
                  } else {
                    retryQueue.add(wakeable);
                  }
                }
                attachPingListener(root, wakeable, rootRenderLanes);
              }
              return false;
            }
        }
        throw new Error(`Unexpected Suspense handler tag (${suspenseBoundary.tag}). This ` + "is a bug in React.");
      } else {
        attachPingListener(root, wakeable, rootRenderLanes);
        renderDidSuspendDelayIfPossible();
        return false;
      }
    }
  }
  if (getIsHydrating()) {
    markDidThrowWhileHydratingDEV();
    const hydrationBoundary = getSuspenseHandler();
    if (hydrationBoundary !== null) {
      if (__DEV__) {
        if (hydrationBoundary.tag === SuspenseListComponent) {
          console.error("SuspenseList should never catch while hydrating. This is a bug in React.");
        }
      }
      if ((hydrationBoundary.flags & ShouldCapture) === NoFlags) {
        hydrationBoundary.flags |= ForceClientRender;
      }
      markSuspenseBoundaryShouldCapture(hydrationBoundary, rootRenderLanes);
      if (value !== HydrationMismatchException) {
        const wrapperError = new Error("There was an error while hydrating but React was able to recover by " + "instead client rendering from the nearest Suspense boundary.", {
          cause: value
        });
        queueHydrationError(createCapturedValueAtFiber(wrapperError, sourceFiber));
      }
      return false;
    } else {
      if (value !== HydrationMismatchException) {
        const wrapperError = new Error("There was an error while hydrating but React was able to recover by " + "instead client rendering the entire root.", {
          cause: value
        });
        queueHydrationError(createCapturedValueAtFiber(wrapperError, sourceFiber));
      }
      const workInProgress: Fiber = (root.current as any).alternate;
      workInProgress.flags |= ShouldCapture;
      const lane = pickArbitraryLane(rootRenderLanes);
      workInProgress.lanes = mergeLanes(workInProgress.lanes, lane);
      const rootErrorInfo = createCapturedValueAtFiber(value, sourceFiber);
      const update = createRootErrorUpdate(workInProgress.stateNode, rootErrorInfo, lane);
      enqueueCapturedUpdate(workInProgress, update);
      renderDidError();
      return false;
    }
  } else {}
  const wrapperError = new Error("There was an error during concurrent rendering but React was able to recover by " + "instead synchronously rendering the entire root.", {
    cause: value
  });
  queueConcurrentError(createCapturedValueAtFiber(wrapperError, sourceFiber));
  renderDidError();
  if (returnFiber === null) {
    return true;
  }
  const errorInfo = createCapturedValueAtFiber(value, sourceFiber);
  let workInProgress: Fiber = returnFiber;
  do {
    switch (workInProgress.tag) {
      case HostRoot:
        {
          workInProgress.flags |= ShouldCapture;
          const lane = pickArbitraryLane(rootRenderLanes);
          workInProgress.lanes = mergeLanes(workInProgress.lanes, lane);
          const update = createRootErrorUpdate(workInProgress.stateNode, errorInfo, lane);
          enqueueCapturedUpdate(workInProgress, update);
          return false;
        }
      case ClassComponent:
        const ctor = workInProgress.type;
        const instance = workInProgress.stateNode;
        if ((workInProgress.flags & DidCapture) === NoFlags && (typeof ctor.getDerivedStateFromError === "function" || instance !== null && typeof instance.componentDidCatch === "function" && !isAlreadyFailedLegacyErrorBoundary(instance))) {
          workInProgress.flags |= ShouldCapture;
          const lane = pickArbitraryLane(rootRenderLanes);
          workInProgress.lanes = mergeLanes(workInProgress.lanes, lane);
          const update = createClassErrorUpdate(lane);
          initializeClassErrorUpdate(update, root, workInProgress, errorInfo);
          enqueueCapturedUpdate(workInProgress, update);
          return false;
        }
        break;
      case OffscreenComponent:
        {
          const offscreenState: OffscreenState | null = workInProgress.memoizedState as any;
          if (offscreenState !== null) {
            workInProgress.flags |= ShouldCapture;
            return false;
          }
          break;
        }
      default:
        break;
    }
    workInProgress = workInProgress.return;
  } while (workInProgress !== null);
  return false;
}
export { throwException, createRootErrorUpdate, createClassErrorUpdate, initializeClassErrorUpdate };