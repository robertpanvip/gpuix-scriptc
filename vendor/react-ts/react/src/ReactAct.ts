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
  if (__DEV__) {
    const prevActQueue = ReactSharedInternals.actQueue;
    const prevActScopeDepth = actScopeDepth;
    actScopeDepth++;
    const queue = ReactSharedInternals.actQueue = prevActQueue !== null ? prevActQueue : [];
    let result;
    let didAwaitActCall = false;
    try {
      result = callback();
    } catch (error) {
      ReactSharedInternals.thrownErrors.push(error);
    }
    if (ReactSharedInternals.thrownErrors.length > 0) {
      popActScope(prevActQueue, prevActScopeDepth);
      const thrownError = aggregateErrors(ReactSharedInternals.thrownErrors);
      ReactSharedInternals.thrownErrors.length = 0;
      throw thrownError;
    }
    if (result !== null && typeof result === "object" && typeof result.then === "function") {
      const thenable = result as any as Thenable<T>;
      queueSeveralMicrotasks(() => {
        if (!didAwaitActCall && !didWarnNoAwaitAct) {
          didWarnNoAwaitAct = true;
          console.error("You called act(async () => ...) without await. " + "This could lead to unexpected testing behaviour, " + "interleaving multiple act calls and mixing their " + "scopes. " + "You should - await act(async () => ...);");
        }
      });
      return {
        then(resolve: (arg0: T) => unknown, reject: (arg0: unknown) => unknown) {
          didAwaitActCall = true;
          thenable.then(returnValue => {
            popActScope(prevActQueue, prevActScopeDepth);
            if (prevActScopeDepth === 0) {
              try {
                flushActQueue(queue);
                queueMacrotask(() => recursivelyFlushAsyncActWork(returnValue, resolve, reject));
              } catch (error) {
                ReactSharedInternals.thrownErrors.push(error);
              }
              if (ReactSharedInternals.thrownErrors.length > 0) {
                const thrownError = aggregateErrors(ReactSharedInternals.thrownErrors);
                ReactSharedInternals.thrownErrors.length = 0;
                reject(thrownError);
              }
            } else {
              resolve(returnValue);
            }
          }, error => {
            popActScope(prevActQueue, prevActScopeDepth);
            if (ReactSharedInternals.thrownErrors.length > 0) {
              const thrownError = aggregateErrors(ReactSharedInternals.thrownErrors);
              ReactSharedInternals.thrownErrors.length = 0;
              reject(thrownError);
            } else {
              reject(error);
            }
          });
        }
      };
    } else {
      const returnValue: T = result as any;
      popActScope(prevActQueue, prevActScopeDepth);
      if (prevActScopeDepth === 0) {
        flushActQueue(queue);
        if (queue.length !== 0) {
          queueSeveralMicrotasks(() => {
            if (!didAwaitActCall && !didWarnNoAwaitAct) {
              didWarnNoAwaitAct = true;
              console.error("A component suspended inside an `act` scope, but the " + "`act` call was not awaited. When testing React " + "components that depend on asynchronous data, you must " + "await the result:\n\n" + "await act(() => ...)");
            }
          });
        }
        ReactSharedInternals.actQueue = null;
      }
      if (ReactSharedInternals.thrownErrors.length > 0) {
        const thrownError = aggregateErrors(ReactSharedInternals.thrownErrors);
        ReactSharedInternals.thrownErrors.length = 0;
        throw thrownError;
      }
      return {
        then(resolve: (arg0: T) => unknown, reject: (arg0: unknown) => unknown) {
          didAwaitActCall = true;
          if (prevActScopeDepth === 0) {
            ReactSharedInternals.actQueue = queue;
            queueMacrotask(() => recursivelyFlushAsyncActWork(returnValue, resolve, reject));
          } else {
            resolve(returnValue);
          }
        }
      };
    }
  } else {
    throw new Error("act(...) is not supported in production builds of React.");
  }
}
function popActScope(prevActQueue: null | Array<RendererTask>, prevActScopeDepth: number) {
  if (__DEV__) {
    if (prevActScopeDepth !== actScopeDepth - 1) {
      console.error("You seem to have overlapping act() calls, this is not supported. " + "Be sure to await previous act() calls before making a new one. ");
    }
    actScopeDepth = prevActScopeDepth;
  }
}
function recursivelyFlushAsyncActWork<T>(returnValue: T, resolve: (arg0: T) => unknown, reject: (arg0: unknown) => unknown) {
  if (__DEV__) {
    const queue = ReactSharedInternals.actQueue;
    if (queue !== null) {
      if (queue.length !== 0) {
        try {
          flushActQueue(queue);
          queueMacrotask(() => recursivelyFlushAsyncActWork(returnValue, resolve, reject));
          return;
        } catch (error) {
          ReactSharedInternals.thrownErrors.push(error);
        }
      } else {
        ReactSharedInternals.actQueue = null;
      }
    }
    if (ReactSharedInternals.thrownErrors.length > 0) {
      const thrownError = aggregateErrors(ReactSharedInternals.thrownErrors);
      ReactSharedInternals.thrownErrors.length = 0;
      reject(thrownError);
    } else {
      resolve(returnValue);
    }
  }
}
let isFlushing = false;
function flushActQueue(queue: Array<RendererTask>) {
  if (__DEV__) {
    if (!isFlushing) {
      isFlushing = true;
      let i = 0;
      try {
        for (; i < queue.length; i++) {
          let callback: RendererTask = queue[i];
          do {
            ReactSharedInternals.didUsePromise = false;
            const continuation = callback(false);
            if (continuation !== null) {
              if (ReactSharedInternals.didUsePromise) {
                queue[i] = callback;
                queue.splice(0, i);
                return;
              }
              callback = continuation;
            } else {
              break;
            }
          } while (true);
        }
        queue.length = 0;
      } catch (error) {
        queue.splice(0, i + 1);
        ReactSharedInternals.thrownErrors.push(error);
      } finally {
        isFlushing = false;
      }
    }
  }
}
const queueSeveralMicrotasks = typeof queueMicrotask === "function" ? (callback: () => void) => {
  queueMicrotask(() => queueMicrotask(callback));
} : queueMacrotask;