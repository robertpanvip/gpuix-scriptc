// @ts-nocheck
import type { Thenable } from "shared/ReactTypes";
import type { RendererTask } from "./ReactSharedInternalsClient";
import ReactSharedInternals from "./ReactSharedInternalsClient";
import queueMacrotask from "shared/enqueueTask";
let actScopeDepth = 0;
let didWarnNoAwaitAct = false;
function aggregateErrors(errors: Array<unknown>): unknown {
  if (errors.length > 1 && typeof AggregateError === "function") {
    return new AggregateError(errors);
  }
  return errors[0];
}
export function act<T>(callback: () => T | Thenable<T>): Thenable<T> {
  {
    throw new Error("act(...) is not supported in production builds of React.");
  }
}
function popActScope(prevActQueue: null | Array<RendererTask>, prevActScopeDepth: number) {
  
}
function recursivelyFlushAsyncActWork<T>(returnValue: T, resolve: (arg0: T) => unknown, reject: (arg0: unknown) => unknown) {
  
}
let isFlushing = false;
function flushActQueue(queue: Array<RendererTask>) {
  
}
const queueSeveralMicrotasks = typeof queueMicrotask === "function" ? (callback: () => void) => {
  queueMicrotask(() => queueMicrotask(callback));
} : queueMacrotask;