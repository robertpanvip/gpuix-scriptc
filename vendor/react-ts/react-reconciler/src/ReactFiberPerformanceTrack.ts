// @ts-nocheck
import type { Fiber } from "./ReactInternalTypes";
import type { Lanes } from "./ReactFiberLane";
import type { CapturedValue } from "./ReactCapturedValue";
import { SuspenseComponent } from "./ReactWorkTags";
import getComponentNameFromFiber from "./getComponentNameFromFiber";
import { getGroupNameOfHighestPriorityLane, includesOnlyHydrationLanes, includesOnlyOffscreenLanes, includesOnlyHydrationOrOffscreenLanes, includesSomeLane } from "./ReactFiberLane";
import { addValueToProperties, addObjectToProperties, addObjectDiffToProperties } from "shared/ReactPerformanceTrackProperties";
import { enableProfilerTimer, enableGestureTransition, enablePerformanceIssueReporting } from "shared/ReactFeatureFlags";
const supportsUserTiming = enableProfilerTimer && typeof console !== "undefined" && typeof console.timeStamp === "function" && (!__DEV__ || typeof performance !== "undefined" && typeof performance.measure === "function");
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
    if (__DEV__ && debugTask) {
      debugTask.run(performance.measure.bind(performance, trigger, reusableComponentOptions));
    } else {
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
  if (__DEV__) {
    return alreadyWarnedForDeepEquality;
  }
  return false;
}
export function popDeepEquality(prev: boolean): void {
  if (__DEV__) {
    alreadyWarnedForDeepEquality = prev;
  }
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
    let selfTime: number = fiber.actualDuration as any;
    if (alternate === null || alternate.child !== fiber.child) {
      for (let child = fiber.child; child !== null; child = child.sibling) {
        selfTime -= child.actualDuration as any;
      }
    }
    const color = selfTime < 0.5 ? wasHydrated ? "tertiary-light" : "primary-light" : selfTime < 10 ? wasHydrated ? "tertiary" : "primary" : selfTime < 100 ? wasHydrated ? "tertiary-dark" : "primary-dark" : "error";
    if (!__DEV__) {
      console.timeStamp(name, startTime, endTime, COMPONENTS_TRACK, undefined, color);
    } else {
      const props = fiber.memoizedProps;
      const debugTask = fiber._debugTask;
      if (props !== null && alternate !== null && alternate.memoizedProps !== props) {
        const properties: Array<[string, string]> = [reusableChangedPropsEntry];
        const isDeeplyEqual = addObjectDiffToProperties(alternate.memoizedProps, props, properties, 0);
        if (properties.length > 1) {
          if (isDeeplyEqual && !alreadyWarnedForDeepEquality && !includesSomeLane(alternate.lanes, committedLanes) && fiber.actualDuration as any > 100) {
            alreadyWarnedForDeepEquality = true;
            properties[0] = reusableDeeplyEqualPropsEntry;
            reusableComponentDevToolDetails.color = "warning";
            reusableComponentDevToolDetails.tooltipText = DEEP_EQUALITY_WARNING;
          } else {
            reusableComponentDevToolDetails.color = color;
            reusableComponentDevToolDetails.tooltipText = name;
          }
          reusableComponentDevToolDetails.properties = properties;
          reusableComponentOptions.start = startTime;
          reusableComponentOptions.end = endTime;
          const measureName = "​" + name;
          if (debugTask != null) {
            debugTask.run(performance.measure.bind(performance, measureName, reusableComponentOptions));
          } else {
            performance.measure(measureName, reusableComponentOptions);
          }
          performance.clearMeasures(measureName);
        } else {
          if (debugTask != null) {
            debugTask.run(() => console.timeStamp(name, startTime, endTime, COMPONENTS_TRACK, undefined, color));
          } else {
            console.timeStamp(name, startTime, endTime, COMPONENTS_TRACK, undefined, color);
          }
        }
      } else {
        if (debugTask != null) {
          debugTask.run(() => console.timeStamp(name, startTime, endTime, COMPONENTS_TRACK, undefined, color));
        } else {
          console.timeStamp(name, startTime, endTime, COMPONENTS_TRACK, undefined, color);
        }
      }
    }
  }
}
export function logComponentErrored(fiber: Fiber, startTime: number, endTime: number, errors: Array<CapturedValue<unknown>>): void {
  if (supportsUserTiming) {
    const name = getComponentNameFromFiber(fiber);
    if (name === null) {
      return;
    }
    if (__DEV__) {
      let debugTask: ConsoleTask | null | undefined = null;
      const properties: Array<[string, string]> = [];
      for (let i = 0; i < errors.length; i++) {
        const capturedValue = errors[i];
        if (debugTask == null && capturedValue.source !== null) {
          debugTask = capturedValue.source._debugTask;
        }
        const error = capturedValue.value;
        const message = typeof error === "object" && error !== null && typeof error.message === "string" ? String(error.message) : String(error);
        properties.push(["Error", message]);
      }
      if (fiber.key !== null) {
        addValueToProperties("key", fiber.key, properties, 0, "");
      }
      if (fiber.memoizedProps !== null) {
        addObjectToProperties(fiber.memoizedProps, properties, 0, "");
      }
      if (debugTask == null) {
        debugTask = fiber._debugTask;
      }
      const options: PerformanceMeasureOptions = {
        start: startTime,
        end: endTime,
        detail: {
          devtools: {
            color: "error",
            track: COMPONENTS_TRACK,
            tooltipText: fiber.tag === SuspenseComponent ? "Hydration failed" : "Error boundary caught an error",
            properties
          }
        }
      };
      const measureName = "​" + name;
      if (__DEV__ && debugTask) {
        debugTask.run(performance.measure.bind(performance, measureName, options));
      } else {
        performance.measure(measureName, options);
      }
      performance.clearMeasures(measureName);
    } else {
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
    if (__DEV__) {
      const properties: Array<[string, string]> = [];
      for (let i = 0; i < errors.length; i++) {
        const capturedValue = errors[i];
        const error = capturedValue.value;
        const message = typeof error === "object" && error !== null && typeof error.message === "string" ? String(error.message) : String(error);
        properties.push(["Error", message]);
      }
      if (fiber.key !== null) {
        addValueToProperties("key", fiber.key, properties, 0, "");
      }
      if (fiber.memoizedProps !== null) {
        addObjectToProperties(fiber.memoizedProps, properties, 0, "");
      }
      const options = {
        start: startTime,
        end: endTime,
        detail: {
          devtools: {
            color: "error",
            track: COMPONENTS_TRACK,
            tooltipText: "A lifecycle or effect errored",
            properties
          }
        }
      };
      const debugTask = fiber._debugTask;
      const measureName = "​" + name;
      if (debugTask) {
        debugTask.run(performance.measure.bind(performance, measureName, options));
      } else {
        performance.measure(measureName, options);
      }
      performance.clearMeasures(measureName);
    } else {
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
    if (__DEV__ && debugTask) {
      debugTask.run(() => console.timeStamp(name, startTime, endTime, COMPONENTS_TRACK, undefined, color));
    } else {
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
    if (__DEV__ && debugTask) {
      debugTask.run(() => console.timeStamp("Suspended", startTime, endTime, COMPONENTS_TRACK, undefined, "primary-light"));
    } else {
      console.timeStamp("Suspended", startTime, endTime, COMPONENTS_TRACK, undefined, "primary-light");
    }
  }
}
export function logActionYieldTime(startTime: number, endTime: number, suspendedFiber: Fiber): void {
  if (supportsUserTiming) {
    const debugTask = suspendedFiber._debugTask;
    if (__DEV__ && debugTask) {
      debugTask.run(() => console.timeStamp("Action", startTime, endTime, COMPONENTS_TRACK, undefined, "primary-light"));
    } else {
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
      if (__DEV__ && debugTask) {
        debugTask.run(() => console.timeStamp(eventIsRepeat ? "Consecutive" : "Event: " + eventType, eventTime, updateTime, currentTrack, LANES_TRACK_GROUP, color));
      } else {
        console.timeStamp(eventIsRepeat ? "Consecutive" : "Event: " + eventType, eventTime, updateTime, currentTrack, LANES_TRACK_GROUP, color);
      }
    }
    if (renderStartTime > updateTime) {
      const color = isSpawnedUpdate ? "error" : includesOnlyHydrationOrOffscreenLanes(lanes) ? "tertiary-light" : "primary-light";
      const label = isPingedUpdate ? "Promise Resolved" : isSpawnedUpdate ? "Cascading Update" : renderStartTime - updateTime > 5 ? "Update Blocked" : "Update";
      if (__DEV__) {
        const properties = [];
        if (updateComponentName != null) {
          properties.push(["Component name", updateComponentName]);
        }
        if (updateMethodName != null) {
          properties.push(["Method name", updateMethodName]);
        }
        const measureOptions = {
          start: updateTime,
          end: renderStartTime,
          detail: {
            devtools: {
              properties,
              track: currentTrack,
              trackGroup: LANES_TRACK_GROUP,
              color
            }
          }
        };
        if (enablePerformanceIssueReporting && isSpawnedUpdate) {
          measureOptions.detail.devtools.performanceIssue = reusableCascadingUpdateIssue;
        }
        if (debugTask) {
          debugTask.run(performance.measure.bind(performance, label, measureOptions));
        } else {
          performance.measure(label, measureOptions);
        }
        performance.clearMeasures(label);
      } else {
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
      if (__DEV__ && debugTask) {
        debugTask.run(() => console.timeStamp(eventIsRepeat ? "Consecutive" : "Event: " + eventType, eventTime, updateTime, currentTrack, LANES_TRACK_GROUP, color));
      } else {
        console.timeStamp(eventIsRepeat ? "Consecutive" : "Event: " + eventType, eventTime, updateTime, currentTrack, LANES_TRACK_GROUP, color);
      }
    }
    if (renderStartTime > updateTime) {
      const label = isPingedUpdate ? "Promise Resolved" : renderStartTime - updateTime > 5 ? "Gesture Blocked" : "Gesture";
      if (__DEV__) {
        const properties = [];
        if (updateComponentName != null) {
          properties.push(["Component name", updateComponentName]);
        }
        if (updateMethodName != null) {
          properties.push(["Method name", updateMethodName]);
        }
        const measureOptions = {
          start: updateTime,
          end: renderStartTime,
          detail: {
            devtools: {
              properties,
              track: currentTrack,
              trackGroup: LANES_TRACK_GROUP,
              color: "primary-light"
            }
          }
        };
        if (debugTask) {
          debugTask.run(performance.measure.bind(performance, label, measureOptions));
        } else {
          performance.measure(label, measureOptions);
        }
        performance.clearMeasures(label);
      } else {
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
      if (__DEV__ && debugTask) {
        debugTask.run(() => console.timeStamp(eventIsRepeat ? "Consecutive" : "Event: " + eventType, eventTime, startTime, currentTrack, LANES_TRACK_GROUP, color));
      } else {
        console.timeStamp(eventIsRepeat ? "Consecutive" : "Event: " + eventType, eventTime, startTime, currentTrack, LANES_TRACK_GROUP, color);
      }
    }
    if (updateTime > startTime) {
      if (__DEV__ && debugTask) {
        debugTask.run(() => console.timeStamp("Action", startTime, updateTime, currentTrack, LANES_TRACK_GROUP, "primary-dark"));
      } else {
        console.timeStamp("Action", startTime, updateTime, currentTrack, LANES_TRACK_GROUP, "primary-dark");
      }
    }
    if (renderStartTime > updateTime) {
      const label = isPingedUpdate ? "Promise Resolved" : renderStartTime - updateTime > 5 ? "Update Blocked" : "Update";
      if (__DEV__) {
        const properties = [];
        if (updateComponentName != null) {
          properties.push(["Component name", updateComponentName]);
        }
        if (updateMethodName != null) {
          properties.push(["Method name", updateMethodName]);
        }
        const measureOptions = {
          start: updateTime,
          end: renderStartTime,
          detail: {
            devtools: {
              properties,
              track: currentTrack,
              trackGroup: LANES_TRACK_GROUP,
              color: "primary-light"
            }
          }
        };
        if (debugTask) {
          debugTask.run(performance.measure.bind(performance, label, measureOptions));
        } else {
          performance.measure(label, measureOptions);
        }
        performance.clearMeasures(label);
      } else {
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
    if (__DEV__ && debugTask) {
      debugTask.run(() => console.timeStamp(label, startTime, endTime, currentTrack, LANES_TRACK_GROUP, color));
    } else {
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
    if (__DEV__ && debugTask) {
      debugTask.run(() => console.timeStamp(label, startTime, endTime, currentTrack, LANES_TRACK_GROUP, color));
    } else {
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
    if (__DEV__ && debugTask) {
      debugTask.run(() => console.timeStamp("Prewarm", startTime, endTime, currentTrack, LANES_TRACK_GROUP, color));
    } else {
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
    if (__DEV__ && debugTask) {
      debugTask.run(() => console.timeStamp("Suspended", startTime, endTime, currentTrack, LANES_TRACK_GROUP, color));
    } else {
      console.timeStamp("Suspended", startTime, endTime, currentTrack, LANES_TRACK_GROUP, color);
    }
  }
}
export function logRecoveredRenderPhase(startTime: number, endTime: number, lanes: Lanes, recoverableErrors: Array<CapturedValue<unknown>>, hydrationFailed: boolean, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    if (__DEV__) {
      const properties: Array<[string, string]> = [];
      for (let i = 0; i < recoverableErrors.length; i++) {
        const capturedValue = recoverableErrors[i];
        const error = capturedValue.value;
        const message = typeof error === "object" && error !== null && typeof error.message === "string" ? String(error.message) : String(error);
        properties.push(["Recoverable Error", message]);
      }
      const options: PerformanceMeasureOptions = {
        start: startTime,
        end: endTime,
        detail: {
          devtools: {
            color: "primary-dark",
            track: currentTrack,
            trackGroup: LANES_TRACK_GROUP,
            tooltipText: hydrationFailed ? "Hydration Failed" : "Recovered after Error",
            properties
          }
        }
      };
      if (debugTask) {
        debugTask.run(performance.measure.bind(performance, "Recovered", options));
      } else {
        performance.measure("Recovered", options);
      }
      performance.clearMeasures("Recovered");
    } else {
      console.timeStamp("Recovered", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "error");
    }
  }
}
export function logErroredRenderPhase(startTime: number, endTime: number, lanes: Lanes, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    if (__DEV__ && debugTask) {
      debugTask.run(() => console.timeStamp("Errored", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "error"));
    } else {
      console.timeStamp("Errored", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "error");
    }
  }
}
export function logInconsistentRender(startTime: number, endTime: number, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    if (__DEV__ && debugTask) {
      debugTask.run(() => console.timeStamp("Teared Render", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "error"));
    } else {
      console.timeStamp("Teared Render", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "error");
    }
  }
}
export function logSuspendedCommitPhase(startTime: number, endTime: number, reason: string, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    if (__DEV__ && debugTask) {
      debugTask.run(() => console.timeStamp(reason, startTime, endTime, currentTrack, LANES_TRACK_GROUP, "secondary-light"));
    } else {
      console.timeStamp(reason, startTime, endTime, currentTrack, LANES_TRACK_GROUP, "secondary-light");
    }
  }
}
export function logSuspendedViewTransitionPhase(startTime: number, endTime: number, reason: string, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    if (__DEV__ && debugTask) {
      debugTask.run(() => console.timeStamp(reason, startTime, endTime, currentTrack, LANES_TRACK_GROUP, "secondary-light"));
    } else {
      console.timeStamp(reason, startTime, endTime, currentTrack, LANES_TRACK_GROUP, "secondary-light");
    }
  }
}
export function logCommitErrored(startTime: number, endTime: number, errors: Array<CapturedValue<unknown>>, passive: boolean, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    if (__DEV__) {
      const properties: Array<[string, string]> = [];
      for (let i = 0; i < errors.length; i++) {
        const capturedValue = errors[i];
        const error = capturedValue.value;
        const message = typeof error === "object" && error !== null && typeof error.message === "string" ? String(error.message) : String(error);
        properties.push(["Error", message]);
      }
      const options: PerformanceMeasureOptions = {
        start: startTime,
        end: endTime,
        detail: {
          devtools: {
            color: "error",
            track: currentTrack,
            trackGroup: LANES_TRACK_GROUP,
            tooltipText: passive ? "Remaining Effects Errored" : "Commit Errored",
            properties
          }
        }
      };
      if (debugTask) {
        debugTask.run(performance.measure.bind(performance, "Errored", options));
      } else {
        performance.measure("Errored", options);
      }
      performance.clearMeasures("Errored");
    } else {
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
    if (__DEV__ && debugTask) {
      debugTask.run(() => console.timeStamp(abortedViewTransition ? "Commit Interrupted View Transition" : "Commit", startTime, endTime, currentTrack, LANES_TRACK_GROUP, abortedViewTransition ? "error" : "secondary-dark"));
    } else {
      console.timeStamp(abortedViewTransition ? "Commit Interrupted View Transition" : "Commit", startTime, endTime, currentTrack, LANES_TRACK_GROUP, abortedViewTransition ? "error" : "secondary-dark");
    }
  }
}
export function logPaintYieldPhase(startTime: number, endTime: number, delayedUntilPaint: boolean, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    if (__DEV__ && debugTask) {
      debugTask.run(() => console.timeStamp(delayedUntilPaint ? "Waiting for Paint" : "Waiting", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "secondary-light"));
    } else {
      console.timeStamp(delayedUntilPaint ? "Waiting for Paint" : "Waiting", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "secondary-light");
    }
  }
}
export function logApplyGesturePhase(startTime: number, endTime: number, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    if (__DEV__ && debugTask) {
      debugTask.run(() => console.timeStamp("Create Ghost Tree", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "secondary-dark"));
    } else {
      console.timeStamp("Create Ghost Tree", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "secondary-dark");
    }
  }
}
export function logStartViewTransitionYieldPhase(startTime: number, endTime: number, abortedViewTransition: boolean, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    if (__DEV__ && debugTask) {
      debugTask.run(() => console.timeStamp(abortedViewTransition ? "Interrupted View Transition" : "Starting Animation", startTime, endTime, currentTrack, LANES_TRACK_GROUP, abortedViewTransition ? "error" : "secondary-light"));
    } else {
      console.timeStamp(abortedViewTransition ? "Interrupted View Transition" : "Starting Animation", startTime, endTime, currentTrack, LANES_TRACK_GROUP, abortedViewTransition ? " error" : "secondary-light");
    }
  }
}
export function logAnimatingPhase(startTime: number, endTime: number, debugTask: null | ConsoleTask): void {
  if (supportsUserTiming) {
    if (endTime <= startTime) {
      return;
    }
    if (__DEV__ && debugTask) {
      debugTask.run(() => console.timeStamp("Animating", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "secondary-dark"));
    } else {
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
    if (__DEV__ && debugTask) {
      debugTask.run(() => console.timeStamp("Remaining Effects", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "secondary-dark"));
    } else {
      console.timeStamp("Remaining Effects", startTime, endTime, currentTrack, LANES_TRACK_GROUP, "secondary-dark");
    }
  }
}