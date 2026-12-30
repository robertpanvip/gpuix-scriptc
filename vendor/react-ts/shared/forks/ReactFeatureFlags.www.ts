const dynamicFeatureFlags = require("ReactFeatureFlags");
export const {
  alwaysThrottleRetries,
  disableLegacyContextForFunctionComponents,
  disableSchedulerTimeoutInWorkLoop,
  enableInfiniteRenderLoopDetection,
  enableInfiniteRenderLoopDetectionForceThrow,
  enableConditionalUseWarning,
  enableNoCloningMemoCache,
  enableObjectFiber,
  enableRetryLaneExpiration,
  enableTransitionTracing,
  enableSuspenseThrottleConfig,
  retryLaneExpirationMs,
  syncLaneExpirationMs,
  transitionLaneExpirationMs,
  enableSuspenseyImages,
  enableViewTransition,
  enableScrollEndPolyfill,
  enableInternalInstanceMap,
  enableViewTransitionParentEnterExit
} = dynamicFeatureFlags;
export const enableProfilerTimer = __PROFILE__;
export const enableProfilerCommitHooks = __PROFILE__;
export const enableProfilerNestedUpdatePhase = __PROFILE__;
export const enableUpdaterTracking = __PROFILE__;
export const enableSuspenseAvoidThisFallback: boolean = true;
export const enableCPUSuspense: boolean = true;
export const enableMoveBefore: boolean = false;
export const disableInputAttributeSyncing: boolean = false;
export const enableLegacyFBSupport: boolean = true;
export const enableYieldingBeforePassive: boolean = false;
export const enableThrottledScheduling: boolean = false;
export const enableComponentPerformanceTrack: boolean = true;
export const enablePerformanceIssueReporting: boolean = false;
export const enableSchedulingProfiler: boolean = __PROFILE__ && dynamicFeatureFlags.enableSchedulingProfiler;
export const disableLegacyContext = __EXPERIMENTAL__;
export const enableAsyncIterableChildren: boolean = false;
export const enableFlightWeakThenables: boolean = false;
export const enableFlightTee: boolean = false;
export const enableFlightObjectReferences: boolean = false;
export const enableFlightLedgers: boolean = false;
export const enableTaint: boolean = false;
export const disableCommentsAsDOMContainers: boolean = false;
export const enableCreateEventHandleAPI: boolean = true;
export const enableScopeAPI: boolean = true;
export const enableSuspenseCallback: boolean = true;
export const enableLegacyHidden: boolean = true;
export const disableTextareaChildren = __EXPERIMENTAL__;
export const enableFizzExternalRuntime: boolean = true;
export const passChildrenWhenCloningPersistedNodes: boolean = false;
export const disableClientCache: boolean = true;
export const enableReactTestRendererWarning: boolean = false;
export const enableGestureTransition: boolean = false;
export const enableFizzBlockingRender: boolean = true;
export const enableSrcObject: boolean = false;
export const enableHydrationChangeEvent: boolean = false;
export const enableDefaultTransitionIndicator: boolean = true;
export const ownerStackLimit = 10000;
export const enableOptimisticKey: boolean = false;
export const eprh_enableUseKeyedStateCompilerLint: boolean = false;
export const eprh_enableVerboseNoSetStateInEffectCompilerLint: boolean = false;
export const eprh_enableExhaustiveEffectDependenciesCompilerLint: "off" | "all" | "extra-only" | "missing-only" = "off";
null as any as ExportsType as FeatureFlagsType as ExportsType;