// @ts-nocheck
import type { Fiber } from "./ReactInternalTypes";
import type { Lanes } from "./ReactFiberLane";
import type { CapturedValue } from "./ReactCapturedValue";
import { SuspenseComponent } from "./ReactWorkTags";
import getComponentNameFromFiber from "./getComponentNameFromFiber";
import { getGroupNameOfHighestPriorityLane, includesOnlyHydrationLanes, includesOnlyOffscreenLanes, includesOnlyHydrationOrOffscreenLanes, includesSomeLane } from "./ReactFiberLane";
import { addValueToProperties, addObjectToProperties, addObjectDiffToProperties } from "shared/ReactPerformanceTrackProperties";
import { enableProfilerTimer, enableGestureTransition, enablePerformanceIssueReporting } from "shared/ReactFeatureFlags";
const supportsUserTiming = enableProfilerTimer && typeof console !== "undefined" && typeof console.timeStamp === "function" && (true);
const COMPONENTS_TRACK = "Components ⚛";
const LANES_TRACK_GROUP = "Scheduler ⚛";
let currentTrack: string = "Blocking";
export function setCurrentTrackFromLanes(lanes: Lanes): void {
  currentTrack = getGroupNameOfHighestPriorityLane(lanes);
}
export function markAllLanesInOrder() {
  if (supportsUserTiming) {
    console.timeStamp("Blocking Track", 0.003, 0.003, "Blocking", LANES_TRACK_GROUP, "primary-light");
    if (enableGestureTransition) {
      console.timeStamp("Gesture Track", 0.003, 0.003, "Gesture", LANES_TRACK_GROUP, "primary-light");
    }
    console.timeStamp("Transition Track", 0.003, 0.003, "Transition", LANES_TRACK_GROUP, "primary-light");
    console.timeStamp("Suspense Track", 0.003, 0.003, "Suspense", LANES_TRACK_GROUP, "primary-light");
    console.timeStamp("Idle Track", 0.003, 0.003, "Idle", LANES_TRACK_GROUP, "primary-light");
  }
}
function logComponentTrigger(fiber: Fiber, startTime: number, endTime: number, trigger: string) {
  if (supportsUserTiming) {
    reusableComponentOptions.start = startTime;
    reusableComponentOptions.end = endTime;
    reusableComponentDevToolDetails.color = "warning";
    reusableComponentDevToolDetails.tooltipText = trigger;
    reusableComponentDevToolDetails.properties = null;
    const debugTask = fiber._debugTask;
    {
      performance.measure(trigger, reusableComponentOptions);
    }
    performance.clearMeasures(trigger);
  }
}
export function logComponentMount(fiber: Fiber, startTime: number, endTime: number): void {
  logComponentTrigger(fiber, startTime, endTime, "Mount");
}
export function logComponentUnmount(fiber: Fiber, startTime: number, endTime: number): void {
  logComponentTrigger(fiber, startTime, endTime, "Unmount");
}
export function logComponentReappeared(fiber: Fiber, startTime: number, endTime: number): void {
  logComponentTrigger(fiber, startTime, endTime, "Reconnect");
}
export function logComponentDisappeared(fiber: Fiber, startTime: number, endTime: number): void {
  logComponentTrigger(fiber, startTime, endTime, "Disconnect");
}
let alreadyWarnedForDeepEquality = false;
export function pushDeepEquality(): boolean {
  
  return false;
}
export function popDeepEquality(prev: boolean): void {
  
}
const reusableComponentDevToolDetails = {
  color: "primary",
  properties: null as null | Array<[string, string]>,
  tooltipText: "",
  track: COMPONENTS_TRACK
};
const reusableComponentOptions: PerformanceMeasureOptions = {
  start: -0,
  end: -0,
  detail: {
    devtools: reusableComponentDevToolDetails
  }
};
const reusableChangedPropsEntry = ["Changed Props", ""] as [string, string];
const reusableCascadingUpdateIssue = {
  name: "React: Cascading Update",
  severity: "warning",
  description: "A cascading update is an update that is triggered during an ongoing render. This can lead to performance issues.",
  learnMoreUrl: "https://react.dev/reference/dev-tools/react-performance-tracks#cascading-updates"
};
const DEEP_EQUALITY_WARNING = "This component received deeply equal props. It might benefit from useMemo or the React Compiler in its owner.";
const reusableDeeplyEqualPropsEntry = ["Changed Props", DEEP_EQUALITY_WARNING] as [string, string];
export function logComponentRender(fiber: Fiber, startTime: number, endTime: number, wasHydrated: boolean, committedLanes: Lanes): void {
  const name = getComponentNameFromFiber(fiber);
  if (name === null) {
    return;
  }
  if (supportsUserTiming) {
    const alternate = fiber.alternate;
    let selfTime: number = fiber.actualDuration as unknown;
    if (alternate === null || alternate.child !== fiber.child) {
      for (let child = fiber.child; child !== null; child = child.sibling) {
        selfTime -= child.actualDuration as unknown;
      }
    }
    const color = selfTime < 0.5 ? wasHydrated ? "tertiary-light" : "primary-light" : selfTime < 10 ? wasHydrated ? "tertiary" : "primary" : selfTime < 100 ? wasHydrated ? "tertiary-dark" : "primary-dark" : "error";
    {
      console.timeStamp(name, startTime, endTime, COMPONENTS_TRACK, undefined, color);
    }
  }
}
export function logComponentErrored(fiber: Fiber, startTime: number, endTime: number, errors: Array<CapturedValue<unknown>>): void {
  if (supportsUserTiming) {
    const name = getComponentNameFromFiber(fiber);
    if (name === null) {
      return;
    }
    {
      console.timeStamp(name, startTime, endTime, COMPONENTS_TRACK, undefined, "error");
    }
  }
}
function logComponentEffectErrored(fiber: Fiber, startTime: number, endTime: number, errors: Array<CapturedValue<unknown>>): void {
  if (supportsUserTiming) {
    const name = getComponentNameFromFiber(fiber);
    if (name === null) {
      return;
    }
    {
      console.timeStamp(name, startTime, endTime, COMPONENTS_TRACK, undefined, "error");
    }
  }
}
export function logComponentEffect(fiber: Fiber, startTime: number, endTime: number, selfTime: number, errors: null | Array<CapturedValue<unknown>>): void {
  if (errors !== null) {
    logComponentEffectErrored(fiber, startTime, endTime, errors);
    return;
  }
  const name = getComponentNameFromFiber(fiber);
  if (name === null) {
    return;
  }
  if (supportsUserTiming) {
    const color = selfTime < 1 ? "secondary-light" : selfTime < 100 ? "secondary" : selfTime < 500 ? "secondary-dark" : "error";
    const debugTask = fiber._debugTask;
    {
      console.timeStamp(name, startTime, endTime, COMPONENTS_TRACK, undefined, color);
    }
  }
}
export function logYieldTime(startTime: number, endTime: number): void {
  if (supportsUserTiming) {
    const yieldDuration = endTime - startTime;
    if (yieldDuration < 3) {
      return;
    }
    const color = yieldDuration < 5 ? "primary-light" : yieldDuration < 10 ? "primary" : yieldDuration < 100 ? "primary-dark" : "error";
    console.timeStamp("Blocked", startTime, endTime, COMPONENTS_TRACK, undefined, color);
  }
}
export function logSuspendedYieldTime(startTime: number, endTime: number, suspendedFiber: Fiber): void {
  if (supportsUserTiming) {
    const debugTask = suspendedFiber._debugTask;
    {
      console.timeStamp("Suspended", startTime, endTime, COMPONENTS_TRACK, undefined, "primary-light");
    }
  }
}
export function logActionYieldTime(startTime: number, endTime: number, suspendedFiber: Fiber): void {
  if (supportsUserTiming) {
    const debugTask = suspendedFiber._debugTask;
    {
      console.timeStamp("Action", startTime, endTime, COMPONENTS_TRACK, undefined, "primary-light");
    }
  }
}
export function logBlockingStart(updateTime: number, eventTime: number, eventType: null | string, eventIsRepeat: boolean, isSpawnedUpdate: boolean, isPingedUpdate: boolean, renderStartTime: number, lanes: Lanes, debugTask: null | ConsoleTask, updateMethodName: null | string, updateComponentName: null | string): void {
  if (supportsUserTiming) {
    currentTrack = "Blocking";
    if (updateTime > 0) {
      if (updateTime > renderStartTime) {
        updateTime = renderStartTime;
      }
    } else {
      updateTime = renderStartTime;
    }
    if (eventTime > 0) {
      if (eventTime > updateTime) {
        eventTime = updateTime;
      }
    } else {
      eventTime = updateTime;
    }
    if (eventType !== null && updateTime > eventTime) {
      const color = eventIsRepeat ? "secondary-light" : "warning";
      {
        console.timeStamp(eventIsRepeat ? "Consecutive" : "Event: " + eventType, eventTime, updateTime, currentTrack, LANES_TRACK_GROUP, color);
      }
    }
    if (renderStartTime > updateTime) {
      const color = isSpawnedUpdate ? "error" : includesOnlyHydrationOrOffscreenLanes(lanes) ? "tertiary-light" : "primary-light";
      const label = isPingedUpdate ? "Promise Resolved" : isSpawnedUpdate ? "Cascading Update" : renderStartTime - updateTime > 5 ? "Update Blocked" : "Update";
      {
        console.timeStamp(label, updateTime, renderStartTime, currentTrack, LANES_TRACK_GROUP, color);
      }
    }
  }
}
export function logGestureStart(updateTime: number, eventTime: number, eventType: null | string, eventIsRepeat: boolean, isPingedUpdate: boolean, renderStartTime: number, debugTask: null | ConsoleTask, updateMethodName: null | string, updateComponentName: null | string): void {
  if (supportsUserTiming) {
    currentTrack = "Gesture";
    if (updateTime > 0) {
      if (updateTime > renderStartTime) {
        updateTime = renderStartTime;
      }
    } else {
      updateTime = renderStartTime;
    }
    if (eventTime > 0) {
      if (eventTime > updateTime) {
        eventTime = updateTime;
      }
    } else {
      eventTime = updateTime;
    }
    if (updateTime > eventTime && eventType !== null) {
      const color = eventIsRepeat ? "secondary-light" : "warning";
      {
        console.timeStamp(eventIsRepeat ? "Consecutive" : "Event: " + eventType, eventTime, updateTime, currentTrack, LANES_TRACK_GROUP, color);
      }
    }
    if (renderStartTime > updateTime) {
      const label = isPingedUpdate ? "Promise Resolved" : renderStartTime - updateTime > 5 ? "Gesture Blocked" : "Gesture";
      {
        console.timeStamp(label, updateTime, renderStartTime, currentTrack, LANES_TRACK_GROUP, "primary-light");
      }
    }
  }
}
export function logTransitionStart(startTime: number, updateTime: number, eventTime: number, eventType: null | string, eventIsRepeat: boolean, isPingedUpdate: boolean, renderStartTime: number, debugTask: null | ConsoleTask, updateMethodName: null | string, updateComponentName: null | string): void {
  if (supportsUserTiming) {
    currentTrack = "Transition";
    if (updateTime > 0) {
      if (updateTime > renderStartTime) {
        updateTime = renderStartTime;
      }
    } else {
      updateTime = renderStartTime;
    }
    if (startTime > 0) {
      if (startTime > updateTime) {
        startTime = updateTime;
      }
    } else {
      startTime = updateTime;
    }
    if (eventTime > 0) {
      if (eventTime > startTime) {
        eventTime = startTime;
      }
    } else {
      eventTime = startTime;
    }
    if (startTime > eventTime && eventType !== null) {
      const color = eventIsRepeat ? "secondary-light" : "warning";
      {
        console.timeStamp(eventIsRepeat ? "Consecutive" : "Event: " + eventType, eventTime, startTime, currentTrack, LANES_TRACK_GROUP, color);
      }
    }
    if (updateTime > startTime) {
      {
        console.timeStamp("Action", startTime, updateTime, currentTrack, LANES_TRACK_GROUP, "primary-dark");
      }
    }
    if (renderStartTime > updateTime) {
      const label = isPingedUpdate ? "Promise Resolved" : renderStartTime - updateTime > 5 ? "Update Blocked" : "Update";
      {
        console.timeStamp(label, updateTime, renderStartTime, currentTrack, LANES_TRACK_GROUP, "primary-light");
      }
    }
  }
}
export function logRenderPhase(startTime: number, endTime: number, lanes: Lanes, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    const color = includesOnlyHydrationOrOffscreenLanes(lanes) ? "tertiary-dark" : "primary-dark";
    const label = includesOnlyOffscreenLanes(lanes) ? "Prepared" : includesOnlyHydrationLanes(lanes) ? "Hydrated" : "Render";
    {
      console.timeStamp(label, startTime, endTime, currentTrack, LANES_TRACK_GROUP, color);
    }
  }
}
export function logInterruptedRenderPhase(startTime: number, endTime: number, lanes: Lanes, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    const color = includesOnlyHydrationOrOffscreenLanes(lanes) ? "tertiary-dark" : "primary-dark";
    const label = includesOnlyOffscreenLanes(lanes) ? "Prewarm" : includesOnlyHydrationLanes(lanes) ? "Interrupted Hydration" : "Interrupted Render";
    {
      console.timeStamp(label, startTime, endTime, currentTrack, LANES_TRACK_GROUP, color);
    }
  }
}
export function logSuspendedRenderPhase(startTime: number, endTime: number, lanes: Lanes, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    const color = includesOnlyHydrationOrOffscreenLanes(lanes) ? "tertiary-dark" : "primary-dark";
    {
      console.timeStamp("Prewarm", startTime, endTime, currentTrack, LANES_TRACK_GROUP, color);
    }
  }
}
export function logSuspendedWithDelayPhase(startTime: number, endTime: number, lanes: Lanes, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    const color = includesOnlyHydrationOrOffscreenLanes(lanes) ? "tertiary-dark" : "primary-dark";
    {
      console.timeStamp("Suspended", startTime, endTime, currentTrack, LANES_TRACK_GROUP, color);
    }
  }
}
export function logRecoveredRenderPhase(startTime: number, endTime: number, lanes: Lanes, recoverableErrors: Array<CapturedValue<unknown>>, hydrationFailed: boolean, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    {
      console.timeStamp("Recovered", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "error");
    }
  }
}
export function logErroredRenderPhase(startTime: number, endTime: number, lanes: Lanes, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    {
      console.timeStamp("Errored", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "error");
    }
  }
}
export function logInconsistentRender(startTime: number, endTime: number, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    {
      console.timeStamp("Teared Render", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "error");
    }
  }
}
export function logSuspendedCommitPhase(startTime: number, endTime: number, reason: string, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    {
      console.timeStamp(reason, startTime, endTime, currentTrack, LANES_TRACK_GROUP, "secondary-light");
    }
  }
}
export function logSuspendedViewTransitionPhase(startTime: number, endTime: number, reason: string, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    {
      console.timeStamp(reason, startTime, endTime, currentTrack, LANES_TRACK_GROUP, "secondary-light");
    }
  }
}
export function logCommitErrored(startTime: number, endTime: number, errors: Array<CapturedValue<unknown>>, passive: boolean, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    {
      console.timeStamp("Errored", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "error");
    }
  }
}
export function logCommitPhase(startTime: number, endTime: number, errors: null | Array<CapturedValue<unknown>>, abortedViewTransition: boolean, debugTask: null | ConsoleTask): void {
  if (errors !== null) {
    logCommitErrored(startTime, endTime, errors, false, debugTask);
    return;
  }
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    {
      console.timeStamp(abortedViewTransition ? "Commit Interrupted View Transition" : "Commit", startTime, endTime, currentTrack, LANES_TRACK_GROUP, abortedViewTransition ? "error" : "secondary-dark");
    }
  }
}
export function logPaintYieldPhase(startTime: number, endTime: number, delayedUntilPaint: boolean, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    {
      console.timeStamp(delayedUntilPaint ? "Waiting for Paint" : "Waiting", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "secondary-light");
    }
  }
}
export function logApplyGesturePhase(startTime: number, endTime: number, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    {
      console.timeStamp("Create Ghost Tree", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "secondary-dark");
    }
  }
}
export function logStartViewTransitionYieldPhase(startTime: number, endTime: number, abortedViewTransition: boolean, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    {
      console.timeStamp(abortedViewTransition ? "Interrupted View Transition" : "Starting Animation", startTime, endTime, currentTrack, LANES_TRACK_GROUP, abortedViewTransition ? " error" : "secondary-light");
    }
  }
}
export function logAnimatingPhase(startTime: number, endTime: number, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    {
      console.timeStamp("Animating", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "secondary-dark");
    }
  }
}
export function logPassiveCommitPhase(startTime: number, endTime: number, errors: null | Array<CapturedValue<unknown>>, debugTask: null | ConsoleTask): void {
  if (errors !== null) {
    logCommitErrored(startTime, endTime, errors, true, debugTask);
    return;
  }
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    {
      console.timeStamp("Remaining Effects", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "secondary-dark");
    }
  }
}