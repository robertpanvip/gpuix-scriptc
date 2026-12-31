import type { ReactNodeList, ReactFormState } from "shared/ReactTypes";
import type { FiberRoot, Fiber, SuspenseHydrationCallbacks, TransitionTracingCallbacks } from "./ReactInternalTypes";
import type { Container } from "./ReactFiberConfig";
import { noTimeout } from "./ReactFiberConfig";
import { createHostRootFiber } from "./ReactFiber";
import { NoLane, NoLanes, NoTimestamp, TotalLanes, createLaneMap } from "./ReactFiberLane";
import { enableSuspenseCallback, enableProfilerCommitHooks, enableProfilerTimer, enableUpdaterTracking, enableTransitionTracing, enableViewTransition, enableGestureTransition, enableDefaultTransitionIndicator, enableSuspenseThrottleConfig } from "shared/ReactFeatureFlags";
import { DEFAULT_SUSPENSE_THROTTLE_MS, getValidSuspenseThrottle, validateSuspenseThrottle } from "shared/ReactSuspenseThrottle";
import { initializeUpdateQueue } from "./ReactFiberClassUpdateQueue";
import { ConcurrentRoot } from "./ReactRootTags";
export type RootState = {
  element: unknown;
  isDehydrated: boolean;
};
function FiberRootNode(this: $FlowFixMe, containerInfo: unknown, hydrate: unknown, identifierPrefix: unknown, onUncaughtError: unknown, onCaughtError: unknown, onRecoverableError: unknown, onDefaultTransitionIndicator: unknown, formState: ReactFormState<unknown, unknown> | null) {
  (this as Record<string | symbol, unknown>).tag = ConcurrentRoot;
  (this as Record<string | symbol, unknown>).containerInfo = containerInfo;
  (this as Record<string | symbol, unknown>).pendingChildren = null;
  (this as Record<string | symbol, unknown>).current = null;
  (this as Record<string | symbol, unknown>).pingCache = null;
  (this as Record<string | symbol, unknown>).timeoutHandle = noTimeout;
  (this as Record<string | symbol, unknown>).cancelPendingCommit = null;
  (this as Record<string | symbol, unknown>).suspendedCommitLanes = NoLanes;
  (this as Record<string | symbol, unknown>).context = null;
  (this as Record<string | symbol, unknown>).pendingContext = null;
  (this as Record<string | symbol, unknown>).next = null;
  (this as Record<string | symbol, unknown>).callbackNode = null;
  (this as Record<string | symbol, unknown>).callbackPriority = NoLane;
  (this as Record<string | symbol, unknown>).expirationTimes = createLaneMap(NoTimestamp);
  (this as Record<string | symbol, unknown>).pendingLanes = NoLanes;
  (this as Record<string | symbol, unknown>).suspendedLanes = NoLanes;
  (this as Record<string | symbol, unknown>).pingedLanes = NoLanes;
  (this as Record<string | symbol, unknown>).warmLanes = NoLanes;
  (this as Record<string | symbol, unknown>).expiredLanes = NoLanes;
  if (enableDefaultTransitionIndicator) {
    (this as Record<string | symbol, unknown>).indicatorLanes = NoLanes;
  }
  (this as Record<string | symbol, unknown>).errorRecoveryDisabledLanes = NoLanes;
  (this as Record<string | symbol, unknown>).shellSuspendCounter = 0;
  (this as Record<string | symbol, unknown>).entangledLanes = NoLanes;
  (this as Record<string | symbol, unknown>).entanglements = createLaneMap(NoLanes);
  (this as Record<string | symbol, unknown>).hiddenUpdates = createLaneMap(null);
  (this as Record<string | symbol, unknown>).identifierPrefix = identifierPrefix;
  (this as Record<string | symbol, unknown>).onUncaughtError = onUncaughtError;
  (this as Record<string | symbol, unknown>).onCaughtError = onCaughtError;
  (this as Record<string | symbol, unknown>).onRecoverableError = onRecoverableError;
  if (enableDefaultTransitionIndicator) {
    (this as Record<string | symbol, unknown>).onDefaultTransitionIndicator = onDefaultTransitionIndicator;
    (this as Record<string | symbol, unknown>).pendingIndicator = null;
  }
  if (enableSuspenseCallback) {
    (this as Record<string | symbol, unknown>).hydrationCallbacks = null;
  }
  (this as Record<string | symbol, unknown>).formState = formState;
  if (enableViewTransition) {
    (this as Record<string | symbol, unknown>).transitionTypes = null;
  }
  if (enableSuspenseThrottleConfig) {
    (this as Record<string | symbol, unknown>).pendingRevealThrottleCutoff = -1;
    (this as Record<string | symbol, unknown>).suspenseThrottle = DEFAULT_SUSPENSE_THROTTLE_MS;
  }
  if (enableGestureTransition) {
    (this as Record<string | symbol, unknown>).pendingGestures = null;
    (this as Record<string | symbol, unknown>).gestureClone = null;
  }
  (this as Record<string | symbol, unknown>).incompleteTransitions = new Map();
  if (enableTransitionTracing) {
    (this as Record<string | symbol, unknown>).transitionCallbacks = null;
    (this as Record<string | symbol, unknown>).transitionLanes = createLaneMap(null);
  }
  if (enableProfilerTimer && enableProfilerCommitHooks) {
    (this as Record<string | symbol, unknown>).effectDuration = -0;
    (this as Record<string | symbol, unknown>).passiveEffectDuration = -0;
  }
  if (enableUpdaterTracking) {
    (this as Record<string | symbol, unknown>).memoizedUpdaters = new Set();
    const pendingUpdatersLaneMap: Array<Set<Fiber>> = [];
    (this as Record<string | symbol, unknown>).pendingUpdatersLaneMap = pendingUpdatersLaneMap;
    for (let i = 0; i < TotalLanes; i++) {
      pendingUpdatersLaneMap.push(new Set());
    }
  }
  
}
export function createFiberRoot(containerInfo: Container, hydrate: boolean, initialChildren: ReactNodeList, hydrationCallbacks: null | SuspenseHydrationCallbacks, isStrictMode: boolean, identifierPrefix: string, formState: ReactFormState<unknown, unknown> | null, onUncaughtError: (error: unknown, errorInfo: {
  readonly componentStack?: string | null | undefined;
}) => void, onCaughtError: (error: unknown, errorInfo: {
  readonly componentStack?: string | null | undefined;
  readonly errorBoundary?: React.ComponentType | null | undefined;
}) => void, onRecoverableError: (error: unknown, errorInfo: {
  readonly componentStack?: string | null | undefined;
}) => void, onDefaultTransitionIndicator: () => void | (() => void), transitionCallbacks: null | TransitionTracingCallbacks): FiberRoot {
  const root: FiberRoot = new (FiberRootNode as unknown as new (...args: Array<unknown>) => FiberRoot)(containerInfo, hydrate, identifierPrefix, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator, formState) as FiberRoot;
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
    
    const throttle = getValidSuspenseThrottle(suspenseThrottle);
    root.suspenseThrottle = throttle !== null ? throttle : DEFAULT_SUSPENSE_THROTTLE_MS;
  }
}