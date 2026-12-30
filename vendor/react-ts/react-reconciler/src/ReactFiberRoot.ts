// @ts-nocheck
import type { ReactNodeList, ReactFormState } from "shared/ReactTypes";
import type { FiberRoot, SuspenseHydrationCallbacks, TransitionTracingCallbacks } from "./ReactInternalTypes";
import type { Container } from "./ReactFiberConfig";
import { noTimeout } from "./ReactFiberConfig";
import { createHostRootFiber } from "./ReactFiber";
import { NoLane, NoLanes, NoTimestamp, TotalLanes, createLaneMap } from "./ReactFiberLane";
import { enableSuspenseCallback, enableProfilerCommitHooks, enableProfilerTimer, enableUpdaterTracking, enableTransitionTracing, enableViewTransition, enableGestureTransition, enableDefaultTransitionIndicator, enableSuspenseThrottleConfig } from "shared/ReactFeatureFlags";
import { DEFAULT_SUSPENSE_THROTTLE_MS, getValidSuspenseThrottle, validateSuspenseThrottle } from "shared/ReactSuspenseThrottle";
import { initializeUpdateQueue } from "./ReactFiberClassUpdateQueue";
import { ConcurrentRoot } from "./ReactRootTags";
export type RootState = {
  element: any;
  isDehydrated: boolean;
};
function FiberRootNode(this: $FlowFixMe, containerInfo: any, hydrate: any, identifierPrefix: any, onUncaughtError: any, onCaughtError: any, onRecoverableError: any, onDefaultTransitionIndicator: any, formState: ReactFormState<any, any> | null) {
  this.tag = ConcurrentRoot;
  this.containerInfo = containerInfo;
  this.pendingChildren = null;
  this.current = null;
  this.pingCache = null;
  this.timeoutHandle = noTimeout;
  this.cancelPendingCommit = null;
  this.suspendedCommitLanes = NoLanes;
  this.context = null;
  this.pendingContext = null;
  this.next = null;
  this.callbackNode = null;
  this.callbackPriority = NoLane;
  this.expirationTimes = createLaneMap(NoTimestamp);
  this.pendingLanes = NoLanes;
  this.suspendedLanes = NoLanes;
  this.pingedLanes = NoLanes;
  this.warmLanes = NoLanes;
  this.expiredLanes = NoLanes;
  if (enableDefaultTransitionIndicator) {
    this.indicatorLanes = NoLanes;
  }
  this.errorRecoveryDisabledLanes = NoLanes;
  this.shellSuspendCounter = 0;
  this.entangledLanes = NoLanes;
  this.entanglements = createLaneMap(NoLanes);
  this.hiddenUpdates = createLaneMap(null);
  this.identifierPrefix = identifierPrefix;
  this.onUncaughtError = onUncaughtError;
  this.onCaughtError = onCaughtError;
  this.onRecoverableError = onRecoverableError;
  if (enableDefaultTransitionIndicator) {
    this.onDefaultTransitionIndicator = onDefaultTransitionIndicator;
    this.pendingIndicator = null;
  }
  if (enableSuspenseCallback) {
    this.hydrationCallbacks = null;
  }
  this.formState = formState;
  if (enableViewTransition) {
    this.transitionTypes = null;
  }
  if (enableSuspenseThrottleConfig) {
    this.pendingRevealThrottleCutoff = -1;
    this.suspenseThrottle = DEFAULT_SUSPENSE_THROTTLE_MS;
  }
  if (enableGestureTransition) {
    this.pendingGestures = null;
    this.gestureClone = null;
  }
  this.incompleteTransitions = new Map();
  if (enableTransitionTracing) {
    this.transitionCallbacks = null;
    this.transitionLanes = createLaneMap(null);
  }
  if (enableProfilerTimer && enableProfilerCommitHooks) {
    this.effectDuration = -0;
    this.passiveEffectDuration = -0;
  }
  if (enableUpdaterTracking) {
    this.memoizedUpdaters = new Set();
    const pendingUpdatersLaneMap = this.pendingUpdatersLaneMap = [];
    for (let i = 0; i < TotalLanes; i++) {
      pendingUpdatersLaneMap.push(new Set());
    }
  }
  if (__DEV__) {
    this._debugRootType = hydrate ? "hydrateRoot()" : "createRoot()";
  }
}
export function createFiberRoot(containerInfo: Container, hydrate: boolean, initialChildren: ReactNodeList, hydrationCallbacks: null | SuspenseHydrationCallbacks, isStrictMode: boolean, identifierPrefix: string, formState: ReactFormState<any, any> | null, onUncaughtError: (error: unknown, errorInfo: {
  readonly componentStack?: string | null | undefined;
}) => void, onCaughtError: (error: unknown, errorInfo: {
  readonly componentStack?: string | null | undefined;
  readonly errorBoundary?: React.ComponentType | null | undefined;
}) => void, onRecoverableError: (error: unknown, errorInfo: {
  readonly componentStack?: string | null | undefined;
}) => void, onDefaultTransitionIndicator: () => void | (() => void), transitionCallbacks: null | TransitionTracingCallbacks): FiberRoot {
  const root: FiberRoot = new FiberRootNode(containerInfo, hydrate, identifierPrefix, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator, formState) as any;
  if (enableSuspenseCallback) {
    root.hydrationCallbacks = hydrationCallbacks;
  }
  if (enableTransitionTracing) {
    root.transitionCallbacks = transitionCallbacks;
  }
  const uninitializedFiber = createHostRootFiber(isStrictMode);
  root.current = uninitializedFiber;
  uninitializedFiber.stateNode = root;
  const initialState: RootState = {
    element: initialChildren,
    isDehydrated: hydrate
  };
  uninitializedFiber.memoizedState = initialState;
  initializeUpdateQueue(uninitializedFiber);
  return root;
}
export function setRootSuspenseThrottle(root: FiberRoot, suspenseThrottle: unknown): void {
  if (enableSuspenseThrottleConfig) {
    if (__DEV__) {
      validateSuspenseThrottle(suspenseThrottle, "The `unstable_suspenseThrottle` root option");
    }
    const throttle = getValidSuspenseThrottle(suspenseThrottle);
    root.suspenseThrottle = throttle !== null ? throttle : DEFAULT_SUSPENSE_THROTTLE_MS;
  }
}