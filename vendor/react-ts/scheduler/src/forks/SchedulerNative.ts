import * as Scheduler from "./Scheduler";
import type { Callback, Task } from "./Scheduler";
import type { PriorityLevel } from "../SchedulerPriorities";
type NativeSchedulerType = {
  unstable_ImmediatePriority: number;
  unstable_UserBlockingPriority: number;
  unstable_NormalPriority: number;
  unstable_IdlePriority: number;
  unstable_LowPriority: number;
  unstable_scheduleCallback: (priorityLevel: PriorityLevel, callback: Callback) => Task;
  unstable_cancelCallback: (task: Task) => void;
  unstable_getCurrentPriorityLevel: () => PriorityLevel;
  unstable_shouldYield: () => boolean;
  unstable_requestPaint: () => void;
  unstable_now: () => DOMHighResTimeStamp;
};
var nativeRuntimeScheduler: unknown;
export const unstable_UserBlockingPriority: number = typeof nativeRuntimeScheduler !== "undefined" ? nativeRuntimeScheduler.unstable_UserBlockingPriority : Scheduler.unstable_UserBlockingPriority;
export const unstable_NormalPriority: number = typeof nativeRuntimeScheduler !== "undefined" ? nativeRuntimeScheduler.unstable_NormalPriority : Scheduler.unstable_NormalPriority;
export const unstable_IdlePriority: number = typeof nativeRuntimeScheduler !== "undefined" ? nativeRuntimeScheduler.unstable_IdlePriority : Scheduler.unstable_IdlePriority;
export const unstable_LowPriority: number = typeof nativeRuntimeScheduler !== "undefined" ? nativeRuntimeScheduler.unstable_LowPriority : Scheduler.unstable_LowPriority;
export const unstable_ImmediatePriority: number = typeof nativeRuntimeScheduler !== "undefined" ? nativeRuntimeScheduler.unstable_ImmediatePriority : Scheduler.unstable_ImmediatePriority;
export const unstable_scheduleCallback: (priorityLevel: PriorityLevel, callback: Callback) => Task = typeof nativeRuntimeScheduler !== "undefined" ? nativeRuntimeScheduler.unstable_scheduleCallback : Scheduler.unstable_scheduleCallback;
export const unstable_cancelCallback: (task: Task) => void = typeof nativeRuntimeScheduler !== "undefined" ? nativeRuntimeScheduler.unstable_cancelCallback : Scheduler.unstable_cancelCallback;
export const unstable_getCurrentPriorityLevel: () => PriorityLevel = typeof nativeRuntimeScheduler !== "undefined" ? nativeRuntimeScheduler.unstable_getCurrentPriorityLevel : Scheduler.unstable_getCurrentPriorityLevel;
export const unstable_shouldYield: () => boolean = typeof nativeRuntimeScheduler !== "undefined" ? nativeRuntimeScheduler.unstable_shouldYield : Scheduler.unstable_shouldYield;
export const unstable_requestPaint: () => void = typeof nativeRuntimeScheduler !== "undefined" ? nativeRuntimeScheduler.unstable_requestPaint : Scheduler.unstable_requestPaint;
export const unstable_now: () => number | DOMHighResTimeStamp = typeof nativeRuntimeScheduler !== "undefined" ? nativeRuntimeScheduler.unstable_now : Scheduler.unstable_now;
export const unstable_next: unknown = throwNotImplemented;
export const unstable_runWithPriority: unknown = throwNotImplemented;
export const unstable_wrapCallback: unknown = throwNotImplemented;
export const unstable_forceFrameRate: unknown = throwNotImplemented;
export const unstable_Profiling: unknown = null;
function throwNotImplemented() {
  throw Error("Not implemented.");
}
export type { Callback, Task };
null as unknown as SchedulerExportsType as SchedulerNativeExportsType as SchedulerExportsType;