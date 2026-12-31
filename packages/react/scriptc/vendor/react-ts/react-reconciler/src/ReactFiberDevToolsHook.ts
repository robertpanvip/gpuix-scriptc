import type { Lane, Lanes } from "./ReactFiberLane";
import type { Fiber, FiberRoot } from "./ReactInternalTypes";
import type { ReactNodeList, Wakeable } from "shared/ReactTypes";
import type { EventPriority } from "./ReactEventPriorities";
type DevToolsProfilingHooks = unknown;
import { DidCapture } from "./ReactFiberFlags";
import { enableProfilerTimer, enableSchedulingProfiler } from "shared/ReactFeatureFlags";
import { DiscreteEventPriority, ContinuousEventPriority, DefaultEventPriority, IdleEventPriority } from "./ReactEventPriorities";
import { ImmediatePriority as ImmediateSchedulerPriority, UserBlockingPriority as UserBlockingSchedulerPriority, NormalPriority as NormalSchedulerPriority, IdlePriority as IdleSchedulerPriority, log, unstable_setDisableYieldValue } from "./Scheduler";
var __REACT_DEVTOOLS_GLOBAL_HOOK__: unknown;
let rendererID: unknown = null;
let injectedHook: unknown = null;
let injectedProfilingHooks: DevToolsProfilingHooks | null = null;
let hasLoggedError = false;
export const isDevToolsPresent = typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ !== "undefined";
export function injectInternals(internals: Object): boolean {
  if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ === "undefined") {
    return false;
  }
  const hook = __REACT_DEVTOOLS_GLOBAL_HOOK__;
  if ((hook! as Record<string | symbol, unknown>).isDisabled) {
    return true;
  }
  if (!(hook! as DynamicValue).supportsFiber) {
    
    return true;
  }
  try {
    rendererID = (hook! as { inject: (...args: Array<unknown>) => unknown }).inject(internals);
    injectedHook = hook;
  } catch (err) {
    
  }
  if ((hook! as Record<string | symbol, unknown>).checkDCE) {
    return true;
  } else {
    return false;
  }
}
export function onScheduleRoot(root: FiberRoot, children: ReactNodeList) {
  
}
export function onCommitRoot(root: FiberRoot, eventPriority: EventPriority) {
  if (injectedHook && typeof (injectedHook as Record<string | symbol, unknown>).onCommitFiberRoot === "function") {
    try {
      const didError = (root.current.flags & DidCapture) === DidCapture;
      if (enableProfilerTimer) {
        let schedulerPriority;
        switch (eventPriority) {
          case DiscreteEventPriority:
            schedulerPriority = ImmediateSchedulerPriority;
            break;
          case ContinuousEventPriority:
            schedulerPriority = UserBlockingSchedulerPriority;
            break;
          case DefaultEventPriority:
            schedulerPriority = NormalSchedulerPriority;
            break;
          case IdleEventPriority:
            schedulerPriority = IdleSchedulerPriority;
            break;
          default:
            schedulerPriority = NormalSchedulerPriority;
            break;
        }
        (injectedHook as { onCommitFiberRoot: (...args: Array<unknown>) => unknown }).onCommitFiberRoot(rendererID, root, schedulerPriority, didError);
      } else {
        (injectedHook as { onCommitFiberRoot: (...args: Array<unknown>) => unknown }).onCommitFiberRoot(rendererID, root, undefined, didError);
      }
    } catch (err) {
      
    }
  }
}
export function onPostCommitRoot(root: FiberRoot) {
  if (injectedHook && typeof (injectedHook as DynamicValue).onPostCommitFiberRoot === "function") {
    try {
      (injectedHook as { onPostCommitFiberRoot: (...args: Array<unknown>) => unknown }).onPostCommitFiberRoot(rendererID, root);
    } catch (err) {
      
    }
  }
}
export function onCommitUnmount(fiber: Fiber) {
  if (injectedHook && typeof (injectedHook as DynamicValue).onCommitFiberUnmount === "function") {
    try {
      (injectedHook as { onCommitFiberUnmount: (...args: Array<unknown>) => unknown }).onCommitFiberUnmount(rendererID, fiber);
    } catch (err) {
      
    }
  }
}
export function setIsStrictModeForDevtools(newIsStrictMode: boolean) {
  if (typeof log === "function") {
    (unstable_setDisableYieldValue as (value: boolean) => unknown)(newIsStrictMode);
  }
  if (injectedHook && typeof (injectedHook as DynamicValue).setStrictMode === "function") {
    try {
      (injectedHook as { setStrictMode: (...args: Array<unknown>) => unknown }).setStrictMode(rendererID, newIsStrictMode);
    } catch (err) {
      
    }
  }
}
export function injectProfilingHooks(profilingHooks: DevToolsProfilingHooks): void {
  injectedProfilingHooks = profilingHooks;
}
export function markCommitStarted(lanes: Lanes): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markCommitStarted === "function") {
      (injectedProfilingHooks! as { markCommitStarted: (...args: Array<unknown>) => unknown }).markCommitStarted(lanes);
    }
  }
}
export function markCommitStopped(): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markCommitStopped === "function") {
      (injectedProfilingHooks! as { markCommitStopped: (...args: Array<unknown>) => unknown }).markCommitStopped();
    }
  }
}
export function markComponentRenderStarted(fiber: Fiber): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markComponentRenderStarted === "function") {
      (injectedProfilingHooks! as { markComponentRenderStarted: (...args: Array<unknown>) => unknown }).markComponentRenderStarted(fiber);
    }
  }
}
export function markComponentRenderStopped(): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markComponentRenderStopped === "function") {
      (injectedProfilingHooks! as { markComponentRenderStopped: (...args: Array<unknown>) => unknown }).markComponentRenderStopped();
    }
  }
}
export function markComponentPassiveEffectMountStarted(fiber: Fiber): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markComponentPassiveEffectMountStarted === "function") {
      (injectedProfilingHooks! as { markComponentPassiveEffectMountStarted: (...args: Array<unknown>) => unknown }).markComponentPassiveEffectMountStarted(fiber);
    }
  }
}
export function markComponentPassiveEffectMountStopped(): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markComponentPassiveEffectMountStopped === "function") {
      (injectedProfilingHooks! as { markComponentPassiveEffectMountStopped: (...args: Array<unknown>) => unknown }).markComponentPassiveEffectMountStopped();
    }
  }
}
export function markComponentPassiveEffectUnmountStarted(fiber: Fiber): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markComponentPassiveEffectUnmountStarted === "function") {
      (injectedProfilingHooks! as { markComponentPassiveEffectUnmountStarted: (...args: Array<unknown>) => unknown }).markComponentPassiveEffectUnmountStarted(fiber);
    }
  }
}
export function markComponentPassiveEffectUnmountStopped(): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markComponentPassiveEffectUnmountStopped === "function") {
      (injectedProfilingHooks! as { markComponentPassiveEffectUnmountStopped: (...args: Array<unknown>) => unknown }).markComponentPassiveEffectUnmountStopped();
    }
  }
}
export function markComponentLayoutEffectMountStarted(fiber: Fiber): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markComponentLayoutEffectMountStarted === "function") {
      (injectedProfilingHooks! as { markComponentLayoutEffectMountStarted: (...args: Array<unknown>) => unknown }).markComponentLayoutEffectMountStarted(fiber);
    }
  }
}
export function markComponentLayoutEffectMountStopped(): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markComponentLayoutEffectMountStopped === "function") {
      (injectedProfilingHooks! as { markComponentLayoutEffectMountStopped: (...args: Array<unknown>) => unknown }).markComponentLayoutEffectMountStopped();
    }
  }
}
export function markComponentLayoutEffectUnmountStarted(fiber: Fiber): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markComponentLayoutEffectUnmountStarted === "function") {
      (injectedProfilingHooks! as { markComponentLayoutEffectUnmountStarted: (...args: Array<unknown>) => unknown }).markComponentLayoutEffectUnmountStarted(fiber);
    }
  }
}
export function markComponentLayoutEffectUnmountStopped(): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markComponentLayoutEffectUnmountStopped === "function") {
      (injectedProfilingHooks! as { markComponentLayoutEffectUnmountStopped: (...args: Array<unknown>) => unknown }).markComponentLayoutEffectUnmountStopped();
    }
  }
}
export function markComponentErrored(fiber: Fiber, thrownValue: unknown, lanes: Lanes): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markComponentErrored === "function") {
      (injectedProfilingHooks! as { markComponentErrored: (...args: Array<unknown>) => unknown }).markComponentErrored(fiber, thrownValue, lanes);
    }
  }
}
export function markComponentSuspended(fiber: Fiber, wakeable: Wakeable, lanes: Lanes): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markComponentSuspended === "function") {
      (injectedProfilingHooks! as { markComponentSuspended: (...args: Array<unknown>) => unknown }).markComponentSuspended(fiber, wakeable, lanes);
    }
  }
}
export function markLayoutEffectsStarted(lanes: Lanes): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markLayoutEffectsStarted === "function") {
      (injectedProfilingHooks! as { markLayoutEffectsStarted: (...args: Array<unknown>) => unknown }).markLayoutEffectsStarted(lanes);
    }
  }
}
export function markLayoutEffectsStopped(): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markLayoutEffectsStopped === "function") {
      (injectedProfilingHooks! as { markLayoutEffectsStopped: (...args: Array<unknown>) => unknown }).markLayoutEffectsStopped();
    }
  }
}
export function markPassiveEffectsStarted(lanes: Lanes): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markPassiveEffectsStarted === "function") {
      (injectedProfilingHooks! as { markPassiveEffectsStarted: (...args: Array<unknown>) => unknown }).markPassiveEffectsStarted(lanes);
    }
  }
}
export function markPassiveEffectsStopped(): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markPassiveEffectsStopped === "function") {
      (injectedProfilingHooks! as { markPassiveEffectsStopped: (...args: Array<unknown>) => unknown }).markPassiveEffectsStopped();
    }
  }
}
export function markRenderStarted(lanes: Lanes): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markRenderStarted === "function") {
      (injectedProfilingHooks! as { markRenderStarted: (...args: Array<unknown>) => unknown }).markRenderStarted(lanes);
    }
  }
}
export function markRenderYielded(): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markRenderYielded === "function") {
      (injectedProfilingHooks! as { markRenderYielded: (...args: Array<unknown>) => unknown }).markRenderYielded();
    }
  }
}
export function markRenderStopped(): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markRenderStopped === "function") {
      (injectedProfilingHooks! as { markRenderStopped: (...args: Array<unknown>) => unknown }).markRenderStopped();
    }
  }
}
export function markRenderScheduled(lane: Lane): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markRenderScheduled === "function") {
      (injectedProfilingHooks! as { markRenderScheduled: (...args: Array<unknown>) => unknown }).markRenderScheduled(lane);
    }
  }
}
export function markForceUpdateScheduled(fiber: Fiber, lane: Lane): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markForceUpdateScheduled === "function") {
      (injectedProfilingHooks! as { markForceUpdateScheduled: (...args: Array<unknown>) => unknown }).markForceUpdateScheduled(fiber, lane);
    }
  }
}
export function markStateUpdateScheduled(fiber: Fiber, lane: Lane): void {
  if (enableSchedulingProfiler) {
    if (injectedProfilingHooks !== null && typeof (injectedProfilingHooks! as DynamicValue).markStateUpdateScheduled === "function") {
      (injectedProfilingHooks! as { markStateUpdateScheduled: (...args: Array<unknown>) => unknown }).markStateUpdateScheduled(fiber, lane);
    }
  }
}