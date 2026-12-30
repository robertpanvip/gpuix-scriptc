// @ts-nocheck
import type { FiberRoot } from "./ReactInternalTypes";
import type { Lane, Lanes } from "./ReactFiberLane";
import type { PriorityLevel } from "scheduler/src/SchedulerPriorities";
import type { Transition } from "react/src/ReactStartTransition";
import { disableSchedulerTimeoutInWorkLoop, enableProfilerTimer, enableProfilerNestedUpdatePhase, enableComponentPerformanceTrack, enableYieldingBeforePassive, enableGestureTransition, enableDefaultTransitionIndicator } from "shared/ReactFeatureFlags";
import { NoLane, NoLanes, SyncLane, DefaultLane, getHighestPriorityLane, getNextLanes, includesSyncLane, markStarvedLanesAsExpired, claimNextTransitionUpdateLane, peekNextTransitionUpdateLane, getNextLanesToFlushSync, checkIfRootIsPrerendering, isGestureRender } from "./ReactFiberLane";
import { CommitContext, NoContext, RenderContext, flushPendingEffects, flushPendingEffectsDelayed, getExecutionContext, getWorkInProgressRoot, getWorkInProgressRootRenderLanes, getRootWithPendingPassiveEffects, getPendingPassiveEffectsLanes, hasPendingCommitEffects, isWorkLoopSuspendedOnData, performWorkOnRoot } from "./ReactFiberWorkLoop";
import { ImmediatePriority as ImmediateSchedulerPriority, UserBlockingPriority as UserBlockingSchedulerPriority, NormalPriority as NormalSchedulerPriority, IdlePriority as IdleSchedulerPriority, cancelCallback as Scheduler_cancelCallback, scheduleCallback as Scheduler_scheduleCallback, now } from "./Scheduler";
import { DiscreteEventPriority, ContinuousEventPriority, DefaultEventPriority, IdleEventPriority, lanesToEventPriority } from "./ReactEventPriorities";
import { supportsMicrotasks, scheduleMicrotask, shouldAttemptEagerTransition, trackSchedulerEvent, noTimeout } from "./ReactFiberConfig";
import ReactSharedInternals from "shared/ReactSharedInternals";
import { resetNestedUpdateFlag, syncNestedUpdateFlag } from "./ReactProfilerTimer";
import { peekEntangledActionLane } from "./ReactFiberAsyncAction";
import noop from "shared/noop";
import reportGlobalError from "shared/reportGlobalError";
import { endLaneStorageEvent } from "./ReactFiberLaneStorage";
import { startIsomorphicDefaultIndicatorIfNeeded, hasOngoingIsomorphicIndicator, retainIsomorphicIndicator, markIsomorphicIndicatorHandled } from "./ReactFiberAsyncAction";
export let firstScheduledRoot: FiberRoot | null = null;
let lastScheduledRoot: FiberRoot | null = null;
let didScheduleMicrotask: boolean = false;
let didScheduleMicrotask_act: boolean = false;
let mightHavePendingSyncWork: boolean = false;
let isFlushingWork: boolean = false;
let currentEventTransitionLane: Lane = NoLane;
export function ensureRootIsScheduled(root: FiberRoot): void {
  if (root === lastScheduledRoot || root.next !== null) {} else {
    if (lastScheduledRoot === null) {
      firstScheduledRoot = lastScheduledRoot = root;
    } else {
      lastScheduledRoot.next = root;
      lastScheduledRoot = root;
    }
  }
  mightHavePendingSyncWork = true;
  ensureScheduleIsScheduled();
}
export function ensureScheduleIsScheduled(): void {
  if (__DEV__ && ReactSharedInternals.actQueue !== null) {
    if (!didScheduleMicrotask_act) {
      didScheduleMicrotask_act = true;
      scheduleImmediateRootScheduleTask();
    }
  } else {
    if (!didScheduleMicrotask) {
      didScheduleMicrotask = true;
      scheduleImmediateRootScheduleTask();
    }
  }
}
export function flushSyncWorkOnAllRoots() {
  flushSyncWorkAcrossRoots_impl(NoLanes);
}
function flushSyncWorkAcrossRoots_impl(syncTransitionLanes: Lanes | Lane) {
  if (isFlushingWork) {
    return;
  }
  if (!mightHavePendingSyncWork) {
    return;
  }
  let didPerformSomeWork;
  isFlushingWork = true;
  do {
    didPerformSomeWork = false;
    let root = firstScheduledRoot;
    while (root !== null) {
      if (syncTransitionLanes !== NoLanes) {
        const nextLanes = getNextLanesToFlushSync(root, syncTransitionLanes);
        if (nextLanes !== NoLanes) {
          didPerformSomeWork = true;
          performSyncWorkOnRoot(root, nextLanes);
        }
      } else {
        const workInProgressRoot = getWorkInProgressRoot();
        const workInProgressRootRenderLanes = getWorkInProgressRootRenderLanes();
        const rootHasPendingCommit = root.cancelPendingCommit !== null || root.timeoutHandle !== noTimeout;
        const nextLanes = getNextLanes(root, root === workInProgressRoot ? workInProgressRootRenderLanes : NoLanes, rootHasPendingCommit);
        if ((includesSyncLane(nextLanes) || enableGestureTransition && isGestureRender(nextLanes)) && !checkIfRootIsPrerendering(root, nextLanes)) {
          didPerformSomeWork = true;
          performSyncWorkOnRoot(root, nextLanes);
        }
      }
      root = root.next;
    }
  } while (didPerformSomeWork);
  isFlushingWork = false;
}
function processRootScheduleInImmediateTask() {
  if (enableProfilerTimer && enableComponentPerformanceTrack) {
    trackSchedulerEvent();
  }
  processRootScheduleInMicrotask();
}
function processRootScheduleInMicrotask() {
  didScheduleMicrotask = false;
  if (__DEV__) {
    didScheduleMicrotask_act = false;
  }
  mightHavePendingSyncWork = false;
  let syncTransitionLanes = NoLanes;
  if (currentEventTransitionLane !== NoLane) {
    if (shouldAttemptEagerTransition()) {
      syncTransitionLanes = currentEventTransitionLane;
    } else if (enableDefaultTransitionIndicator) {
      syncTransitionLanes = DefaultLane;
    }
  }
  const currentTime = now();
  let prev: any = null;
  let root = firstScheduledRoot;
  while (root !== null) {
    const next = root.next;
    const nextLanes = scheduleTaskForRootDuringMicrotask(root, currentTime);
    if (nextLanes === NoLane) {
      root.next = null;
      if (prev === null) {
        firstScheduledRoot = next;
      } else {
        prev.next = next;
      }
      if (next === null) {
        lastScheduledRoot = prev;
      }
    } else {
      prev = root;
      if (syncTransitionLanes !== NoLanes || includesSyncLane(nextLanes) || enableGestureTransition && isGestureRender(nextLanes)) {
        mightHavePendingSyncWork = true;
      }
    }
    root = next;
  }
  if (!hasPendingCommitEffects()) {
    flushSyncWorkAcrossRoots_impl(syncTransitionLanes);
  }
  if (currentEventTransitionLane !== NoLane) {
    currentEventTransitionLane = NoLane;
    startDefaultTransitionIndicatorIfNeeded();
  }
  endLaneStorageEvent();
}
function startDefaultTransitionIndicatorIfNeeded() {
  if (!enableDefaultTransitionIndicator) {
    return;
  }
  startIsomorphicDefaultIndicatorIfNeeded();
  let root = firstScheduledRoot;
  while (root !== null) {
    if (root.indicatorLanes !== NoLanes && root.pendingIndicator === null) {
      if (hasOngoingIsomorphicIndicator()) {
        root.pendingIndicator = retainIsomorphicIndicator();
      } else {
        try {
          const onDefaultTransitionIndicator = root.onDefaultTransitionIndicator;
          root.pendingIndicator = onDefaultTransitionIndicator() || noop;
        } catch (x) {
          root.pendingIndicator = noop;
          reportGlobalError(x);
        }
      }
    }
    root = root.next;
  }
}
function scheduleTaskForRootDuringMicrotask(root: FiberRoot, currentTime: number): Lane {
  markStarvedLanesAsExpired(root, currentTime);
  const rootWithPendingPassiveEffects = getRootWithPendingPassiveEffects();
  const pendingPassiveEffectsLanes = getPendingPassiveEffectsLanes();
  const workInProgressRoot = getWorkInProgressRoot();
  const workInProgressRootRenderLanes = getWorkInProgressRootRenderLanes();
  const rootHasPendingCommit = root.cancelPendingCommit !== null || root.timeoutHandle !== noTimeout;
  const nextLanes = enableYieldingBeforePassive && root === rootWithPendingPassiveEffects ? pendingPassiveEffectsLanes : getNextLanes(root, root === workInProgressRoot ? workInProgressRootRenderLanes : NoLanes, rootHasPendingCommit);
  const existingCallbackNode = root.callbackNode;
  if (nextLanes === NoLanes || root === workInProgressRoot && isWorkLoopSuspendedOnData() || root.cancelPendingCommit !== null) {
    if (existingCallbackNode !== null) {
      cancelCallback(existingCallbackNode);
    }
    root.callbackNode = null;
    root.callbackPriority = NoLane;
    return NoLane;
  }
  if (includesSyncLane(nextLanes) && !checkIfRootIsPrerendering(root, nextLanes)) {
    if (existingCallbackNode !== null) {
      cancelCallback(existingCallbackNode);
    }
    root.callbackPriority = SyncLane;
    root.callbackNode = null;
    return SyncLane;
  } else {
    const existingCallbackPriority = root.callbackPriority;
    const newCallbackPriority = getHighestPriorityLane(nextLanes);
    if (newCallbackPriority === existingCallbackPriority && !(__DEV__ && ReactSharedInternals.actQueue !== null && existingCallbackNode !== fakeActCallbackNode)) {
      return newCallbackPriority;
    } else {
      cancelCallback(existingCallbackNode);
    }
    let schedulerPriorityLevel;
    switch (lanesToEventPriority(nextLanes)) {
      case DiscreteEventPriority:
      case ContinuousEventPriority:
        schedulerPriorityLevel = UserBlockingSchedulerPriority;
        break;
      case DefaultEventPriority:
        schedulerPriorityLevel = NormalSchedulerPriority;
        break;
      case IdleEventPriority:
        schedulerPriorityLevel = IdleSchedulerPriority;
        break;
      default:
        schedulerPriorityLevel = NormalSchedulerPriority;
        break;
    }
    const newCallbackNode = scheduleCallback(schedulerPriorityLevel, () => performWorkOnRootViaSchedulerTask(root, false));
    root.callbackPriority = newCallbackPriority;
    root.callbackNode = newCallbackNode;
    return newCallbackPriority;
  }
}
type RenderTaskFn = (didTimeout: boolean) => RenderTaskFn | null;
function performWorkOnRootViaSchedulerTask(root: FiberRoot, didTimeout: boolean): RenderTaskFn | null {
  if (enableProfilerTimer && enableProfilerNestedUpdatePhase) {
    resetNestedUpdateFlag();
  }
  if (enableProfilerTimer && enableComponentPerformanceTrack) {
    trackSchedulerEvent();
  }
  if (hasPendingCommitEffects()) {
    root.callbackNode = null;
    root.callbackPriority = NoLane;
    return null;
  }
  const originalCallbackNode = root.callbackNode;
  const didFlushPassiveEffects = flushPendingEffectsDelayed();
  if (didFlushPassiveEffects) {
    if (root.callbackNode !== originalCallbackNode) {
      return null;
    } else {}
  }
  const workInProgressRoot = getWorkInProgressRoot();
  const workInProgressRootRenderLanes = getWorkInProgressRootRenderLanes();
  const rootHasPendingCommit = root.cancelPendingCommit !== null || root.timeoutHandle !== noTimeout;
  const lanes = getNextLanes(root, root === workInProgressRoot ? workInProgressRootRenderLanes : NoLanes, rootHasPendingCommit);
  if (lanes === NoLanes) {
    return null;
  }
  const forceSync = !disableSchedulerTimeoutInWorkLoop && didTimeout;
  performWorkOnRoot(root, lanes, forceSync);
  scheduleTaskForRootDuringMicrotask(root, now());
  if (root.callbackNode != null && root.callbackNode === originalCallbackNode) {
    return () => performWorkOnRootViaSchedulerTask(root, false);
  }
  return null;
}
function performSyncWorkOnRoot(root: FiberRoot, lanes: Lanes) {
  const didFlushPassiveEffects = flushPendingEffects();
  if (didFlushPassiveEffects) {
    return null;
  }
  if (enableProfilerTimer && enableProfilerNestedUpdatePhase) {
    syncNestedUpdateFlag();
  }
  const forceSync = true;
  performWorkOnRoot(root, lanes, forceSync);
}
const fakeActCallbackNode = {};
function scheduleCallback(priorityLevel: PriorityLevel, callback: RenderTaskFn) {
  if (__DEV__ && ReactSharedInternals.actQueue !== null) {
    ReactSharedInternals.actQueue.push(callback);
    return fakeActCallbackNode;
  } else {
    return Scheduler_scheduleCallback(priorityLevel, callback);
  }
}
function cancelCallback(callbackNode: unknown) {
  if (__DEV__ && callbackNode === fakeActCallbackNode) {} else if (callbackNode !== null) {
    Scheduler_cancelCallback(callbackNode);
  }
}
function scheduleImmediateRootScheduleTask() {
  if (__DEV__ && ReactSharedInternals.actQueue !== null) {
    ReactSharedInternals.actQueue.push(() => {
      processRootScheduleInMicrotask();
      return null;
    });
  }
  if (supportsMicrotasks) {
    scheduleMicrotask(() => {
      const executionContext = getExecutionContext();
      if ((executionContext & (RenderContext | CommitContext)) !== NoContext) {
        Scheduler_scheduleCallback(ImmediateSchedulerPriority, processRootScheduleInImmediateTask);
        return;
      }
      processRootScheduleInMicrotask();
    });
  } else {
    Scheduler_scheduleCallback(ImmediateSchedulerPriority, processRootScheduleInImmediateTask);
  }
}
function getExistingTransitionLane(): Lane {
  return currentEventTransitionLane !== NoLane ? currentEventTransitionLane : peekEntangledActionLane();
}
export function peekTransitionLane(): Lane {
  const lane = getExistingTransitionLane();
  return lane !== NoLane ? lane : peekNextTransitionUpdateLane();
}
export function requestTransitionLane(transition: Transition | null): Lane {
  const lane = getExistingTransitionLane();
  currentEventTransitionLane = lane !== NoLane ? lane : claimNextTransitionUpdateLane();
  return currentEventTransitionLane;
}
export function didCurrentEventScheduleTransition(): boolean {
  return currentEventTransitionLane !== NoLane;
}
export function markIndicatorHandled(root: FiberRoot): void {
  if (enableDefaultTransitionIndicator) {
    root.indicatorLanes &= ~currentEventTransitionLane;
    markIsomorphicIndicatorHandled();
  }
}