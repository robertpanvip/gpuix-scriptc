import type { Fiber } from "react-reconciler/src/ReactInternalTypes";
import type { StartTransitionOptions, GestureProvider, GestureOptions } from "shared/ReactTypes";
import type { TransitionTypes } from "./ReactTransitionType";
import ReactSharedInternals from "shared/ReactSharedInternals";
import { enableTransitionTracing, enableViewTransition, enableGestureTransition } from "shared/ReactFeatureFlags";
import reportGlobalError from "shared/reportGlobalError";
import noop from "shared/noop";
export type Transition = {
  types: null | TransitionTypes;
  gesture: null | GestureProvider;
  name: null | string;
  startTime: number;
  _updatedFibers: Set<Fiber>;
};
function releaseAsyncTransition() {
  
}
export function startTransition(scope: () => void, options?: StartTransitionOptions): void {
  const prevTransition = ReactSharedInternals.T;
  const currentTransition: Transition = {
    types: null,
    gesture: null,
    name: null,
    startTime: -1,
    _updatedFibers: new Set<Fiber>()
  };
  if (enableViewTransition) {
    currentTransition.types = prevTransition !== null ? prevTransition.types : null;
  }
  if (enableGestureTransition) {
    currentTransition.gesture = null;
  }
  if (enableTransitionTracing) {
    currentTransition.name = options !== undefined && options.name !== undefined ? options.name : null;
    currentTransition.startTime = -1;
  }
  
  ReactSharedInternals.T = currentTransition;
  try {
    const returnValue = scope();
    const onStartTransitionFinish = ReactSharedInternals.S;
    if (onStartTransitionFinish !== null) {
      onStartTransitionFinish(currentTransition, returnValue);
    }
    // Cast to a thenable record: scriptc cannot narrow `.then` reads across
    // the union of scope() return values.
    const thenable = returnValue as unknown as {
      then: (onFulfilled: unknown, onRejected: unknown) => void | undefined;
    };
    if (typeof returnValue === "object" && returnValue !== null && typeof thenable.then === "function") {
      
      thenable.then(noop, reportGlobalError);
    }
  } catch (error) {
    reportGlobalError(error);
  } finally {
    warnAboutTransitionSubscriptions(prevTransition, currentTransition);
    if (prevTransition !== null && currentTransition.types !== null) {
      
      prevTransition.types = currentTransition.types;
    }
    ReactSharedInternals.T = prevTransition;
  }
}
export function startGestureTransition(provider: GestureProvider, scope: () => void, options?: GestureOptions & StartTransitionOptions): () => void {
  if (!enableGestureTransition) {
    throw new Error("startGestureTransition should not be exported when the enableGestureTransition flag is off.");
  }
  if (provider == null) {
    throw new Error("A Timeline is required as the first argument to startGestureTransition.");
  }
  const prevTransition = ReactSharedInternals.T;
  const currentTransition: Transition = {
    types: null,
    gesture: null,
    name: null,
    startTime: -1,
    _updatedFibers: new Set<Fiber>()
  };
  if (enableViewTransition) {
    currentTransition.types = null;
  }
  if (enableGestureTransition) {
    currentTransition.gesture = provider;
  }
  if (enableTransitionTracing) {
    currentTransition.name = options !== undefined && options.name !== undefined ? options.name : null;
    currentTransition.startTime = -1;
  }
  
  ReactSharedInternals.T = currentTransition;
  try {
    const returnValue = scope();
    
    const onStartGestureTransitionFinish = ReactSharedInternals.G;
    if (onStartGestureTransitionFinish !== null) {
      return onStartGestureTransitionFinish(currentTransition, provider, options);
    }
  } catch (error) {
    reportGlobalError(error);
  } finally {
    ReactSharedInternals.T = prevTransition;
  }
  return noop;
}
function warnAboutTransitionSubscriptions(prevTransition: Transition | null, currentTransition: Transition) {
  
}