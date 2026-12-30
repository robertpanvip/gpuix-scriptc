// @ts-nocheck
import type { ReactConsumerType, ReactContext, ReactNodeList, ViewTransitionProps, ActivityProps, SuspenseProps, SuspenseListProps, SuspenseListRevealOrder, SuspenseListTailMode, TracingMarkerProps, ProfilerProps, Thenable } from "shared/ReactTypes";
import type { LazyComponent as LazyComponentType } from "react/src/ReactLazy";
import type { Fiber, FiberRoot } from "./ReactInternalTypes";
import type { TypeOfMode } from "./ReactTypeOfMode";
import type { Lanes, Lane } from "./ReactFiberLane";
import type { ActivityState } from "./ReactFiberActivityComponent";
import type { SuspenseState, SuspenseListRenderState } from "./ReactFiberSuspenseComponent";
import type { SuspenseContext } from "./ReactFiberSuspenseContext";
import type { LegacyHiddenProps, OffscreenProps, OffscreenState, OffscreenQueue, OffscreenInstance } from "./ReactFiberOffscreenComponent";
import type { UpdateQueue } from "./ReactFiberClassUpdateQueue";
import type { RootState } from "./ReactFiberRoot";
import type { TracingMarkerInstance } from "./ReactFiberTracingMarkerComponent";
import type { ViewTransitionState } from "./ReactFiberViewTransitionComponent";
import { markComponentRenderStarted, markComponentRenderStopped, setIsStrictModeForDevtools } from "./ReactFiberDevToolsHook";
import { FunctionComponent, ClassComponent, HostRoot, HostComponent, HostHoistable, HostSingleton, HostText, HostPortal, ForwardRef, Fragment, Mode, ContextProvider, ContextConsumer, Profiler, SuspenseComponent, SuspenseListComponent, MemoComponent, SimpleMemoComponent, LazyComponent, ScopeComponent, OffscreenComponent, LegacyHiddenComponent, TracingMarkerComponent, Throw, ViewTransitionComponent, ActivityComponent } from "./ReactWorkTags";
import { NoFlags, PerformedWork, Placement, PlacementDEV, Hydrating, Callback, ContentReset, DidCapture, Update, Ref, RefStatic, ChildDeletion, ForceUpdateForLegacySuspense, StaticMask, ShouldCapture, ForceClientRender, Passive, DidDefer, ViewTransitionNamedStatic, ViewTransitionNamedMount, LayoutStatic } from "./ReactFiberFlags";
import { disableLegacyContext, disableLegacyContextForFunctionComponents, enableProfilerCommitHooks, enableProfilerTimer, enableScopeAPI, enableSuspenseThrottleConfig, enableSchedulingProfiler, enableTransitionTracing, enableLegacyHidden, enableCPUSuspense, enableViewTransition } from "shared/ReactFeatureFlags";
import { validateSuspenseThrottle } from "shared/ReactSuspenseThrottle";
import shallowEqual from "shared/shallowEqual";
import getComponentNameFromFiber from "react-reconciler/src/getComponentNameFromFiber";
import getComponentNameFromType from "shared/getComponentNameFromType";
import ReactStrictModeWarnings from "./ReactStrictModeWarnings";
import { REACT_LAZY_TYPE, REACT_FORWARD_REF_TYPE, REACT_MEMO_TYPE, REACT_CONTEXT_TYPE } from "shared/ReactSymbols";
import { REACT_RECOVERABLE_DIGEST } from "shared/ReactRecoverable";
import { setCurrentFiber } from "./ReactCurrentFiber";
import { resolveTypeForHotReloading } from "./ReactFiberHotReloading";
import { mountChildFibers, reconcileChildFibers, cloneChildFibers, validateSuspenseListChildren } from "./ReactChildFiber";
import { processUpdateQueue, cloneUpdateQueue, enqueueCapturedUpdate, suspendIfUpdateReadFromEntangledAsyncAction } from "./ReactFiberClassUpdateQueue";
import { NoLane, NoLanes, OffscreenLane, DefaultLane, SomeRetryLane, includesSomeLane, includesOnlyRetries, laneToLanes, removeLanes, mergeLanes, intersectLanes, getLanesWithHiddenUpdates, getBumpedLaneForHydration, pickArbitraryLane } from "./ReactFiberLane";
import { StrictLegacyMode } from "./ReactTypeOfMode";
import { shouldSetTextContent, isSuspenseInstancePending, isSuspenseInstanceFallback, getSuspenseInstanceFallbackErrorDetails, supportsHydration, supportsResources, supportsSingletons, isPrimaryRenderer, getResource, createHoistableInstance, HostTransitionContext } from "./ReactFiberConfig";
import type { ActivityInstance, SuspenseInstance } from "./ReactFiberConfig";
import { shouldError, shouldSuspend } from "./ReactFiberReconciler";
import { pushHostContext, pushHostContainer, getRootHostContainer } from "./ReactFiberHostContext";
import { suspenseStackCursor, pushSuspenseListContext, ForceSuspenseFallback, hasSuspenseListContext, setDefaultShallowSuspenseListContext, setShallowSuspenseListContext, pushPrimaryTreeSuspenseHandler, pushFallbackTreeSuspenseHandler, pushDehydratedActivitySuspenseHandler, pushOffscreenSuspenseHandler, pushVisibleOffscreenSuspenseHandler, pushVisibleLegacyHiddenSuspenseHandler, popSuspenseHandler } from "./ReactFiberSuspenseContext";
import { getLaneStorageOfPosition, getHiddenLaneStorage } from "./ReactFiberLaneStorage";
import { peekEntangledActionLane, peekEntangledActionThenable } from "./ReactFiberAsyncAction";
import { pushHiddenContext, reuseHiddenContextOnStack, isCurrentTreeHidden } from "./ReactFiberHiddenContext";
import { findFirstSuspended } from "./ReactFiberSuspenseComponent";
import { pushProvider, lazilyPropagateParentContextChanges, propagateParentContextChangesToDeferredTree, checkIfContextChanged, readContext, prepareToReadContext, scheduleContextWorkOnParentPath } from "./ReactFiberNewContext";
import { renderWithHooks, checkDidRenderIdHook, bailoutHooks, replaySuspendedComponentWithHooks, renderTransitionAwareHostComponentWithHooks } from "./ReactFiberHooks";
import { stopProfilerTimerIfRunning } from "./ReactProfilerTimer";
import { getMaskedContext, getUnmaskedContext, hasContextChanged as hasLegacyContextChanged, pushContextProvider as pushLegacyContextProvider, isContextProvider as isLegacyContextProvider, pushTopLevelContextObject, invalidateContextProvider } from "./ReactFiberLegacyContext";
import { getIsHydrating, enterHydrationState, reenterHydrationStateFromDehydratedActivityInstance, reenterHydrationStateFromDehydratedSuspenseInstance, resetHydrationState, claimHydratableSingleton, tryToClaimNextHydratableInstance, tryToClaimNextHydratableTextInstance, claimNextHydratableActivityInstance, claimNextHydratableSuspenseInstance, warnIfHydrating, queueHydrationError } from "./ReactFiberHydrationContext";
import { constructClassInstance, mountClassInstance, resumeMountClassInstance, updateClassInstance, resolveClassComponentProps } from "./ReactFiberClassComponent";
import { createFiberFromTypeAndProps, createFiberFromFragment, createFiberFromOffscreen, createWorkInProgress, isSimpleFunctionComponent, isFunctionClassComponent } from "./ReactFiber";
import { scheduleUpdateOnFiber, renderDidSuspendDelayIfPossible, markSkippedUpdateLanes, markRenderDerivedCause, getWorkInProgressRoot, getLanesOfHiddenUpdatesNotInRender, peekDeferredLane, markSuspenseListRetry, shouldThrottleSuspenseReveal } from "./ReactFiberWorkLoop";
import { enqueueConcurrentRenderForLane } from "./ReactFiberConcurrentUpdates";
import { createCapturedValueFromError, createCapturedValueAtFiber } from "./ReactCapturedValue";
import { OffscreenVisible } from "./ReactFiberOffscreenComponent";
import { createClassErrorUpdate, initializeClassErrorUpdate } from "./ReactFiberThrow";
import { getForksAtLevel, isForkedChild, pushTreeId, pushMaterializedTreeId } from "./ReactFiberTreeContext";
import { pushRootTransition, pushTransition, getPendingTransitions } from "./ReactFiberTransition";
import { getMarkerInstances, pushMarkerInstance, pushRootMarkerInstance, TransitionTracingMarker } from "./ReactFiberTracingMarkerComponent";
import { callComponentInDEV, callRenderInDEV } from "./ReactFiberCallUserSpace";
import { resolveLazy } from "./ReactFiberThenable";
export const SelectiveHydrationException: unknown = new Error("This is not a real error. It's an implementation detail of React's " + "selective hydration feature. If this leaks into userspace, it's a bug in " + "React. Please file an issue.");
let didReceiveUpdate: boolean = false;
let didWarnAboutBadClass;
let didWarnAboutContextTypeOnFunctionComponent;
let didWarnAboutContextTypes;
let didWarnAboutGetDerivedStateOnFunctionComponent;
export let didWarnAboutReassigningProps: boolean;
let didWarnAboutRevealOrder;
let didWarnAboutTailOptions;
let didWarnAboutClassNameOnViewTransition;
if (__DEV__) {
  didWarnAboutBadClass = {} as {
    [key: string]: boolean;
  };
  didWarnAboutContextTypeOnFunctionComponent = {} as {
    [key: string]: boolean;
  };
  didWarnAboutContextTypes = {} as {
    [key: string]: boolean;
  };
  didWarnAboutGetDerivedStateOnFunctionComponent = {} as {
    [key: string]: boolean;
  };
  didWarnAboutReassigningProps = false;
  didWarnAboutRevealOrder = {} as {
    [key: string]: boolean;
  };
  didWarnAboutTailOptions = {} as {
    [key: string]: boolean;
  };
  didWarnAboutClassNameOnViewTransition = {} as {
    [key: string]: boolean;
  };
}
export function reconcileChildren(current: Fiber | null, workInProgress: Fiber, nextChildren: any, renderLanes: Lanes) {
  if (current === null) {
    workInProgress.child = mountChildFibers(workInProgress, null, nextChildren, renderLanes);
  } else {
    workInProgress.child = reconcileChildFibers(workInProgress, current.child, nextChildren, renderLanes);
  }
}
function forceUnmountCurrentAndReconcile(current: Fiber, workInProgress: Fiber, nextChildren: any, renderLanes: Lanes) {
  workInProgress.child = reconcileChildFibers(workInProgress, current.child, null, renderLanes);
  workInProgress.child = reconcileChildFibers(workInProgress, null, nextChildren, renderLanes);
}
function updateForwardRef(current: Fiber | null, workInProgress: Fiber, Component: any, nextProps: any, renderLanes: Lanes) {
  let render = Component.render;
  if (__DEV__) {
    const resolvedRender = resolveTypeForHotReloading(render);
    if (resolvedRender !== render) {
      render = resolvedRender;
      if (current !== null) {
        didReceiveUpdate = true;
      }
    }
  }
  const ref = workInProgress.ref;
  let propsWithoutRef;
  if ("ref" in nextProps) {
    propsWithoutRef = {} as {
      [key: string]: any;
    };
    for (const key in nextProps) {
      if (key !== "ref") {
        propsWithoutRef[key] = nextProps[key];
      }
    }
  } else {
    propsWithoutRef = nextProps;
  }
  prepareToReadContext(workInProgress, renderLanes);
  if (enableSchedulingProfiler) {
    markComponentRenderStarted(workInProgress);
  }
  const nextChildren = renderWithHooks(current, workInProgress, render, propsWithoutRef, ref, renderLanes);
  const hasId = checkDidRenderIdHook();
  if (enableSchedulingProfiler) {
    markComponentRenderStopped();
  }
  if (current !== null && !didReceiveUpdate) {
    bailoutHooks(current, workInProgress, renderLanes);
    return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
  }
  if (getIsHydrating() && hasId) {
    pushMaterializedTreeId(workInProgress);
  }
  workInProgress.flags |= PerformedWork;
  reconcileChildren(current, workInProgress, nextChildren, renderLanes);
  return workInProgress.child;
}
function updateMemoComponent(current: Fiber | null, workInProgress: Fiber, Component: any, nextProps: any, renderLanes: Lanes): null | Fiber {
  if (current === null) {
    const type = Component.type;
    if (isSimpleFunctionComponent(type) && Component.compare === null) {
      let resolvedType = type;
      if (__DEV__) {
        resolvedType = resolveTypeForHotReloading(type);
      }
      workInProgress.tag = SimpleMemoComponent;
      workInProgress.type = resolvedType;
      if (__DEV__) {
        validateFunctionComponentInDev(workInProgress, type);
      }
      return updateSimpleMemoComponent(current, workInProgress, resolvedType, nextProps, renderLanes);
    }
    const child = createFiberFromTypeAndProps(Component.type, null, nextProps, workInProgress, workInProgress.mode, renderLanes);
    child.ref = workInProgress.ref;
    child.return = workInProgress;
    workInProgress.child = child;
    return child;
  }
  const currentChild = current.child as any as Fiber;
  const hasScheduledUpdateOrContext = checkScheduledUpdateOrContext(current, renderLanes);
  if (!hasScheduledUpdateOrContext) {
    const prevProps = currentChild.memoizedProps;
    let compare = Component.compare;
    compare = compare !== null ? compare : shallowEqual;
    if (compare(prevProps, nextProps) && current.ref === workInProgress.ref) {
      return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
    }
  }
  workInProgress.flags |= PerformedWork;
  const newChild = createWorkInProgress(currentChild, nextProps);
  newChild.ref = workInProgress.ref;
  newChild.return = workInProgress;
  workInProgress.child = newChild;
  return newChild;
}
function updateSimpleMemoComponent(current: Fiber | null, workInProgress: Fiber, Component: any, nextProps: any, renderLanes: Lanes): null | Fiber {
  if (current !== null) {
    const prevProps = current.memoizedProps;
    if (shallowEqual(prevProps, nextProps) && current.ref === workInProgress.ref && (__DEV__ ? workInProgress.type === current.type : true)) {
      didReceiveUpdate = false;
      workInProgress.pendingProps = nextProps = prevProps;
      if (!checkScheduledUpdateOrContext(current, renderLanes)) {
        workInProgress.lanes = current.lanes;
        return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
      } else if ((current.flags & ForceUpdateForLegacySuspense) !== NoFlags) {
        didReceiveUpdate = true;
      }
    }
  }
  return updateFunctionComponent(current, workInProgress, Component, nextProps, renderLanes);
}
function getPendingLanesOfHiddenChildren(current: Fiber): Lanes {
  let lanes: Lanes = NoLanes;
  let child = current.child;
  while (child !== null) {
    lanes = mergeLanes(mergeLanes(lanes, child.lanes), child.childLanes);
    child = child.sibling;
  }
  return lanes;
}
function removeLanesExceptHiddenUpdates(pendingLanes: Lanes, lanes: Lanes): Lanes {
  let remainingLanes = removeLanes(pendingLanes, lanes);
  const lanesNotRenderedByRoot = getLanesOfHiddenUpdatesNotInRender(lanes);
  const root = getWorkInProgressRoot();
  if (lanesNotRenderedByRoot !== NoLanes && root !== null) {
    remainingLanes = mergeLanes(remainingLanes, getLanesWithHiddenUpdates(root, intersectLanes(pendingLanes, lanesNotRenderedByRoot)));
  }
  return remainingLanes;
}
function updateOffscreenComponent(current: Fiber | null, workInProgress: Fiber, renderLanes: Lanes, nextProps: OffscreenProps) {
  const nextChildren = nextProps.children;
  const prevState: OffscreenState | null = current !== null ? current.memoizedState : null;
  if (current === null && workInProgress.stateNode === null) {
    const primaryChildInstance: OffscreenInstance = {
      _visibility: OffscreenVisible,
      _pendingMarkers: null,
      _retryCache: null,
      _transitions: null
    };
    workInProgress.stateNode = primaryChildInstance;
  }
  if (nextProps.mode === "hidden" || enableLegacyHidden && nextProps.mode === "unstable-defer-without-hiding") {
    const didSuspend = (workInProgress.flags & DidCapture) !== NoFlags;
    if (didSuspend) {
      const nextBaseLanes = prevState !== null ? mergeLanes(prevState.baseLanes, renderLanes) : renderLanes;
      let remainingChildLanes;
      if (current !== null) {
        workInProgress.child = current.child;
        const lanesWeJustAttempted = nextBaseLanes;
        remainingChildLanes = removeLanesExceptHiddenUpdates(getPendingLanesOfHiddenChildren(current), lanesWeJustAttempted);
      } else {
        remainingChildLanes = NoLanes;
        workInProgress.child = null;
      }
      return deferHiddenOffscreenComponent(current, workInProgress, nextBaseLanes, renderLanes, remainingChildLanes);
    }
    if (!includesSomeLane(renderLanes, OffscreenLane as Lane)) {
      workInProgress.lanes = laneToLanes(OffscreenLane);
      const nextBaseLanes = prevState !== null ? mergeLanes(prevState.baseLanes, renderLanes) : renderLanes;
      let remainingChildLanes: Lanes = laneToLanes(OffscreenLane);
      if (current !== null) {
        const lanesAlreadyDeferred = nextBaseLanes;
        remainingChildLanes = mergeLanes(remainingChildLanes, removeLanesExceptHiddenUpdates(getPendingLanesOfHiddenChildren(current), lanesAlreadyDeferred));
      }
      return deferHiddenOffscreenComponent(current, workInProgress, nextBaseLanes, renderLanes, remainingChildLanes);
    } else {
      const nextState: OffscreenState = {
        baseLanes: NoLanes,
        deferredAction: null,
        laneStorage: getHiddenLaneStorage(workInProgress)
      };
      workInProgress.memoizedState = nextState;
      if (current !== null) {
        pushTransition(workInProgress, null);
      }
      if (prevState !== null) {
        pushHiddenContext(workInProgress, prevState);
      } else {
        reuseHiddenContextOnStack(workInProgress);
      }
      pushOffscreenSuspenseHandler(workInProgress);
    }
  } else {
    if (prevState !== null) {
      let transitions: any = null;
      if (enableTransitionTracing) {
        const instance: OffscreenInstance | null = workInProgress.stateNode;
        if (instance !== null && instance._transitions != null) {
          transitions = Array.from(instance._transitions);
        }
      }
      pushTransition(workInProgress, transitions);
      let hiddenContext: OffscreenState = prevState;
      const deferredAction = prevState.deferredAction;
      if (deferredAction !== null && deferredAction === peekEntangledActionThenable()) {
        hiddenContext = {
          baseLanes: removeLanes(prevState.baseLanes, peekEntangledActionLane()),
          deferredAction: null,
          laneStorage: null
        };
      }
      pushHiddenContext(workInProgress, hiddenContext);
    } else {
      if (current !== null) {
        pushTransition(workInProgress, null);
      }
      reuseHiddenContextOnStack(workInProgress);
    }
    if (enableLegacyHidden && workInProgress.tag === LegacyHiddenComponent) {
      pushVisibleLegacyHiddenSuspenseHandler(workInProgress);
    } else {
      pushVisibleOffscreenSuspenseHandler(workInProgress);
    }
    workInProgress.memoizedState = null;
  }
  reconcileChildren(current, workInProgress, nextChildren, renderLanes);
  return workInProgress.child;
}
function bailoutOffscreenComponent(current: Fiber | null, workInProgress: Fiber): Fiber | null {
  if ((current === null || current.tag !== OffscreenComponent) && workInProgress.stateNode === null) {
    const primaryChildInstance: OffscreenInstance = {
      _visibility: OffscreenVisible,
      _pendingMarkers: null,
      _retryCache: null,
      _transitions: null
    };
    workInProgress.stateNode = primaryChildInstance;
  }
  return workInProgress.sibling;
}
function getDeferredAction(prevState: OffscreenState | null, renderLanes: Lanes): Thenable<void> | null {
  const action = peekEntangledActionThenable();
  if (action === null) {
    return null;
  }
  if (prevState !== null) {
    if (prevState.deferredAction === action) {
      return action;
    }
    if (includesSomeLane(prevState.baseLanes, peekEntangledActionLane())) {
      return null;
    }
  }
  if (isCurrentTreeHidden()) {
    return null;
  }
  return includesSomeLane(renderLanes, peekEntangledActionLane()) ? action : null;
}
function deferHiddenOffscreenComponent(current: Fiber | null, workInProgress: Fiber, nextBaseLanes: Lanes, renderLanes: Lanes, remainingChildLanes: Lanes) {
  const nextState: OffscreenState = {
    baseLanes: nextBaseLanes,
    deferredAction: getDeferredAction(current !== null ? current.memoizedState : null, renderLanes),
    laneStorage: getHiddenLaneStorage(workInProgress)
  };
  workInProgress.memoizedState = nextState;
  if (current !== null) {
    pushTransition(workInProgress, null);
  }
  reuseHiddenContextOnStack(workInProgress);
  pushOffscreenSuspenseHandler(workInProgress);
  if (current !== null) {
    propagateParentContextChangesToDeferredTree(current, workInProgress, renderLanes);
  }
  workInProgress.childLanes = remainingChildLanes;
  return null;
}
function updateLegacyHiddenComponent(current: null | Fiber, workInProgress: Fiber, renderLanes: Lanes) {
  const nextProps: LegacyHiddenProps = workInProgress.pendingProps;
  return updateOffscreenComponent(current, workInProgress, renderLanes, nextProps);
}
function mountActivityChildren(workInProgress: Fiber, nextProps: ActivityProps, renderLanes: Lanes) {
  if (__DEV__) {
    const activityProps: Record<string, any> = nextProps as any;
    const hiddenProp = activityProps.hidden;
    if (hiddenProp !== undefined) {
      console.error("<Activity> doesn't accept a hidden prop. Use mode=\"hidden\" instead.\n" + "- <Activity %s>\n" + "+ <Activity %s>", hiddenProp === true ? "hidden" : hiddenProp === false ? "hidden={false}" : "hidden={...}", hiddenProp ? "mode=\"hidden\"" : "mode=\"visible\"");
    }
  }
  const nextChildren = nextProps.children;
  const nextMode = nextProps.mode;
  const mode = workInProgress.mode;
  const offscreenChildProps: OffscreenProps = {
    mode: nextMode,
    children: nextChildren
  };
  const primaryChildFragment = mountWorkInProgressOffscreenFiber(offscreenChildProps, mode, renderLanes);
  primaryChildFragment.ref = workInProgress.ref;
  workInProgress.child = primaryChildFragment;
  primaryChildFragment.return = workInProgress;
  return primaryChildFragment;
}
function retryActivityComponentWithoutHydrating(current: Fiber, workInProgress: Fiber, renderLanes: Lanes) {
  reconcileChildFibers(workInProgress, current.child, null, renderLanes);
  const nextProps: ActivityProps = workInProgress.pendingProps;
  const primaryChildFragment = mountActivityChildren(workInProgress, nextProps, renderLanes);
  primaryChildFragment.flags |= Placement;
  popSuspenseHandler(workInProgress);
  workInProgress.memoizedState = null;
  return primaryChildFragment;
}
function mountDehydratedActivityComponent(workInProgress: Fiber, activityInstance: ActivityInstance, renderLanes: Lanes): null | Fiber {
  workInProgress.lanes = laneToLanes(OffscreenLane);
  return null;
}
function updateDehydratedActivityComponent(current: Fiber, workInProgress: Fiber, didSuspend: boolean, nextProps: ActivityProps, activityInstance: ActivityInstance, activityState: ActivityState, renderLanes: Lanes): null | Fiber {
  pushDehydratedActivitySuspenseHandler(workInProgress);
  if (!didSuspend) {
    warnIfHydrating();
    if (includesSomeLane(renderLanes, OffscreenLane as Lane)) {
      markRenderDerivedCause(workInProgress);
    }
    if (!didReceiveUpdate) {
      lazilyPropagateParentContextChanges(current, workInProgress, renderLanes);
    }
    const hasContextChanged = includesSomeLane(renderLanes, current.childLanes);
    if (didReceiveUpdate || hasContextChanged) {
      if (isCurrentTreeHidden()) {
        return retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes);
      }
      const root = getWorkInProgressRoot();
      if (root !== null) {
        const attemptHydrationAtLane = getBumpedLaneForHydration(root, renderLanes);
        if (attemptHydrationAtLane !== NoLane && attemptHydrationAtLane !== activityState.retryLane) {
          activityState.retryLane = attemptHydrationAtLane;
          enqueueConcurrentRenderForLane(current, attemptHydrationAtLane);
          scheduleUpdateOnFiber(root, current, attemptHydrationAtLane);
          throw SelectiveHydrationException;
        } else {}
      }
      renderDidSuspendDelayIfPossible();
      return retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes);
    } else {
      reenterHydrationStateFromDehydratedActivityInstance(workInProgress, activityInstance, activityState.treeContext);
      const primaryChildFragment = mountActivityChildren(workInProgress, nextProps, renderLanes);
      primaryChildFragment.flags |= Hydrating | PlacementDEV;
      return primaryChildFragment;
    }
  } else {
    if (workInProgress.flags & ForceClientRender) {
      workInProgress.flags &= ~ForceClientRender;
      return retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes);
    } else if (workInProgress.memoizedState as null | ActivityState !== null) {
      workInProgress.child = current.child;
      workInProgress.flags |= DidCapture;
      return null;
    } else {
      throw new Error("Client rendering an Activity suspended it again. This is a bug in React.");
    }
  }
}
function updateActivityComponent(current: null | Fiber, workInProgress: Fiber, renderLanes: Lanes) {
  const nextProps: ActivityProps = workInProgress.pendingProps;
  const didSuspend = (workInProgress.flags & DidCapture) !== NoFlags;
  workInProgress.flags &= ~DidCapture;
  if (current === null) {
    if (getIsHydrating()) {
      if (nextProps.mode === "hidden") {
        const primaryChildFragment = mountActivityChildren(workInProgress, nextProps, renderLanes);
        workInProgress.lanes = laneToLanes(OffscreenLane);
        const nextState: OffscreenState = {
          baseLanes: NoLanes,
          deferredAction: null,
          laneStorage: getHiddenLaneStorage(primaryChildFragment)
        };
        primaryChildFragment.memoizedState = nextState;
        return bailoutOffscreenComponent(null, primaryChildFragment);
      } else {
        pushDehydratedActivitySuspenseHandler(workInProgress);
        const dehydrated: ActivityInstance = claimNextHydratableActivityInstance(workInProgress);
        return mountDehydratedActivityComponent(workInProgress, dehydrated, renderLanes);
      }
    }
    return mountActivityChildren(workInProgress, nextProps, renderLanes);
  } else {
    const prevState: null | ActivityState = current.memoizedState;
    if (prevState !== null) {
      const dehydrated = prevState.dehydrated;
      return updateDehydratedActivityComponent(current, workInProgress, didSuspend, nextProps, dehydrated, prevState, renderLanes);
    }
    const currentChild: Fiber = current.child as any;
    const nextChildren = nextProps.children;
    const nextMode = nextProps.mode;
    const offscreenChildProps: OffscreenProps = {
      mode: nextMode,
      children: nextChildren
    };
    if (includesSomeLane(renderLanes, OffscreenLane as Lane) && includesSomeLane(renderLanes, current.lanes)) {
      markRenderDerivedCause(workInProgress);
    }
    const primaryChildFragment = updateWorkInProgressOffscreenFiber(currentChild, offscreenChildProps);
    primaryChildFragment.ref = workInProgress.ref;
    workInProgress.child = primaryChildFragment;
    primaryChildFragment.return = workInProgress;
    return primaryChildFragment;
  }
}
function updateTracingMarkerComponent(current: Fiber | null, workInProgress: Fiber, renderLanes: Lanes) {
  if (!enableTransitionTracing) {
    return null;
  }
  const nextProps: TracingMarkerProps = workInProgress.pendingProps;
  if (current === null) {
    const currentTransitions = getPendingTransitions();
    if (currentTransitions !== null) {
      const markerInstance: TracingMarkerInstance = {
        tag: TransitionTracingMarker,
        transitions: new Set(currentTransitions),
        pendingBoundaries: null,
        name: nextProps.name,
        aborts: null
      };
      workInProgress.stateNode = markerInstance;
      workInProgress.flags |= Passive;
    }
  } else {
    if (__DEV__) {
      if (current.memoizedProps.name !== nextProps.name) {
        console.error("Changing the name of a tracing marker after mount is not supported. " + "To remount the tracing marker, pass it a new key.");
      }
    }
  }
  const instance: TracingMarkerInstance | null = workInProgress.stateNode;
  if (instance !== null) {
    pushMarkerInstance(workInProgress, instance);
  }
  const nextChildren = nextProps.children;
  reconcileChildren(current, workInProgress, nextChildren, renderLanes);
  return workInProgress.child;
}
function updateFragment(current: Fiber | null, workInProgress: Fiber, renderLanes: Lanes) {
  const nextChildren = workInProgress.pendingProps;
  markRef(current, workInProgress);
  reconcileChildren(current, workInProgress, nextChildren, renderLanes);
  return workInProgress.child;
}
function updateMode(current: Fiber | null, workInProgress: Fiber, renderLanes: Lanes) {
  const nextChildren = workInProgress.pendingProps.children;
  reconcileChildren(current, workInProgress, nextChildren, renderLanes);
  return workInProgress.child;
}
function updateProfiler(current: Fiber | null, workInProgress: Fiber, renderLanes: Lanes) {
  if (enableProfilerTimer) {
    workInProgress.flags |= Update;
    if (enableProfilerCommitHooks) {
      workInProgress.flags |= Passive;
      const stateNode = workInProgress.stateNode;
      stateNode.effectDuration = -0;
      stateNode.passiveEffectDuration = -0;
    }
  }
  const nextProps: ProfilerProps = workInProgress.pendingProps;
  const nextChildren = nextProps.children;
  reconcileChildren(current, workInProgress, nextChildren, renderLanes);
  return workInProgress.child;
}
function markRef(current: Fiber | null, workInProgress: Fiber) {
  const ref = workInProgress.ref;
  if (ref === null) {
    if (current !== null && current.ref !== null) {
      workInProgress.flags |= Ref | RefStatic;
    }
  } else {
    if (typeof ref !== "function" && typeof ref !== "object") {
      throw new Error("Expected ref to be a function, an object returned by React.createRef(), or undefined/null.");
    }
    if (current === null || current.ref !== ref) {
      workInProgress.flags |= Ref | RefStatic;
    }
  }
}
function updateFunctionComponent(current: null | Fiber, workInProgress: Fiber, Component: any, nextProps: any, renderLanes: Lanes) {
  if (__DEV__) {
    if (Component.prototype && typeof Component.prototype.render === "function") {
      const componentName = getComponentNameFromType(Component) || "Unknown";
      if (!didWarnAboutBadClass[componentName]) {
        console.error("The <%s /> component appears to have a render method, but doesn't extend React.Component. " + "This is likely to cause errors. Change %s to extend React.Component instead.", componentName, componentName);
        didWarnAboutBadClass[componentName] = true;
      }
    }
    if (workInProgress.mode & StrictLegacyMode) {
      ReactStrictModeWarnings.recordLegacyContextWarning(workInProgress, null);
    }
    if (current === null) {
      validateFunctionComponentInDev(workInProgress, workInProgress.type);
      if (Component.contextTypes) {
        const componentName = getComponentNameFromType(Component) || "Unknown";
        if (!didWarnAboutContextTypes[componentName]) {
          didWarnAboutContextTypes[componentName] = true;
          if (disableLegacyContext) {
            console.error("%s uses the legacy contextTypes API which was removed in React 19. " + "Use React.createContext() with React.useContext() instead. " + "(https://react.dev/link/legacy-context)", componentName);
          } else {
            console.error("%s uses the legacy contextTypes API which will be removed soon. " + "Use React.createContext() with React.useContext() instead. " + "(https://react.dev/link/legacy-context)", componentName);
          }
        }
      }
    }
  }
  let context;
  if (!disableLegacyContext && !disableLegacyContextForFunctionComponents) {
    const unmaskedContext = getUnmaskedContext(workInProgress, Component, true);
    context = getMaskedContext(workInProgress, unmaskedContext);
  }
  let nextChildren;
  let hasId;
  prepareToReadContext(workInProgress, renderLanes);
  if (enableSchedulingProfiler) {
    markComponentRenderStarted(workInProgress);
  }
  if (__DEV__) {
    nextChildren = renderWithHooks(current, workInProgress, Component, nextProps, context, renderLanes);
    hasId = checkDidRenderIdHook();
  } else {
    nextChildren = renderWithHooks(current, workInProgress, Component, nextProps, context, renderLanes);
    hasId = checkDidRenderIdHook();
  }
  if (enableSchedulingProfiler) {
    markComponentRenderStopped();
  }
  if (current !== null && !didReceiveUpdate) {
    bailoutHooks(current, workInProgress, renderLanes);
    return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
  }
  if (getIsHydrating() && hasId) {
    pushMaterializedTreeId(workInProgress);
  }
  workInProgress.flags |= PerformedWork;
  reconcileChildren(current, workInProgress, nextChildren, renderLanes);
  return workInProgress.child;
}
export function replayFunctionComponent(current: Fiber | null, workInProgress: Fiber, nextProps: any, Component: any, secondArg: any, renderLanes: Lanes): Fiber | null {
  prepareToReadContext(workInProgress, renderLanes);
  if (enableSchedulingProfiler) {
    markComponentRenderStarted(workInProgress);
  }
  const nextChildren = replaySuspendedComponentWithHooks(current, workInProgress, Component, nextProps, secondArg);
  const hasId = checkDidRenderIdHook();
  if (enableSchedulingProfiler) {
    markComponentRenderStopped();
  }
  if (current !== null && !didReceiveUpdate) {
    bailoutHooks(current, workInProgress, renderLanes);
    return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
  }
  if (getIsHydrating() && hasId) {
    pushMaterializedTreeId(workInProgress);
  }
  workInProgress.flags |= PerformedWork;
  reconcileChildren(current, workInProgress, nextChildren, renderLanes);
  return workInProgress.child;
}
function updateClassComponent(current: Fiber | null, workInProgress: Fiber, Component: any, nextProps: any, renderLanes: Lanes) {
  if (__DEV__) {
    switch (shouldError(workInProgress)) {
      case false:
        {
          const instance = workInProgress.stateNode;
          const ctor = workInProgress.type;
          const tempInstance = new ctor(workInProgress.memoizedProps, instance.context);
          const state = tempInstance.state;
          instance.updater.enqueueSetState(instance, state, null);
          break;
        }
      case true:
        {
          workInProgress.flags |= DidCapture;
          workInProgress.flags |= ShouldCapture;
          const error = new Error("Simulated error coming from DevTools");
          const lane = pickArbitraryLane(renderLanes);
          workInProgress.lanes = mergeLanes(workInProgress.lanes, lane);
          const root: FiberRoot | null = getWorkInProgressRoot();
          if (root === null) {
            throw new Error("Expected a work-in-progress root. This is a bug in React. Please file an issue.");
          }
          const update = createClassErrorUpdate(lane);
          initializeClassErrorUpdate(update, root, workInProgress, createCapturedValueAtFiber(error, workInProgress));
          enqueueCapturedUpdate(workInProgress, update);
          break;
        }
    }
  }
  let hasContext;
  if (isLegacyContextProvider(Component)) {
    hasContext = true;
    pushLegacyContextProvider(workInProgress);
  } else {
    hasContext = false;
  }
  prepareToReadContext(workInProgress, renderLanes);
  const instance = workInProgress.stateNode;
  let shouldUpdate;
  if (instance === null) {
    constructClassInstance(workInProgress, Component, nextProps);
    mountClassInstance(workInProgress, Component, nextProps, renderLanes);
    shouldUpdate = true;
  } else if (current === null) {
    shouldUpdate = resumeMountClassInstance(workInProgress, Component, nextProps, renderLanes);
  } else {
    shouldUpdate = updateClassInstance(current, workInProgress, Component, nextProps, renderLanes);
  }
  const nextUnitOfWork = finishClassComponent(current, workInProgress, Component, shouldUpdate, hasContext, renderLanes);
  if (__DEV__) {
    const inst = workInProgress.stateNode;
    if (shouldUpdate && inst.props !== nextProps) {
      if (!didWarnAboutReassigningProps) {
        console.error("It looks like %s is reassigning its own `this.props` while rendering. " + "This is not supported and can lead to confusing bugs.", getComponentNameFromFiber(workInProgress) || "a component");
      }
      didWarnAboutReassigningProps = true;
    }
  }
  return nextUnitOfWork;
}
function finishClassComponent(current: Fiber | null, workInProgress: Fiber, Component: any, shouldUpdate: boolean, hasContext: boolean, renderLanes: Lanes) {
  markRef(current, workInProgress);
  const didCaptureError = (workInProgress.flags & DidCapture) !== NoFlags;
  if (!shouldUpdate && !didCaptureError) {
    if (hasContext) {
      invalidateContextProvider(workInProgress, Component, false);
    }
    return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
  }
  const instance = workInProgress.stateNode;
  if (__DEV__) {
    setCurrentFiber(workInProgress);
  }
  let nextChildren;
  if (didCaptureError && typeof Component.getDerivedStateFromError !== "function") {
    nextChildren = null;
    if (enableProfilerTimer) {
      stopProfilerTimerIfRunning(workInProgress);
    }
  } else {
    if (enableSchedulingProfiler) {
      markComponentRenderStarted(workInProgress);
    }
    if (__DEV__) {
      nextChildren = callRenderInDEV(instance);
      if (workInProgress.mode & StrictLegacyMode) {
        setIsStrictModeForDevtools(true);
        try {
          callRenderInDEV(instance);
        } finally {
          setIsStrictModeForDevtools(false);
        }
      }
    } else {
      nextChildren = instance.render();
    }
    if (enableSchedulingProfiler) {
      markComponentRenderStopped();
    }
  }
  workInProgress.flags |= PerformedWork;
  if (current !== null && didCaptureError) {
    forceUnmountCurrentAndReconcile(current, workInProgress, nextChildren, renderLanes);
  } else {
    reconcileChildren(current, workInProgress, nextChildren, renderLanes);
  }
  workInProgress.memoizedState = instance.state;
  if (hasContext) {
    invalidateContextProvider(workInProgress, Component, true);
  }
  return workInProgress.child;
}
function pushHostRootContext(workInProgress: Fiber) {
  const root = workInProgress.stateNode as FiberRoot;
  if (root.pendingContext) {
    pushTopLevelContextObject(workInProgress, root.pendingContext, root.pendingContext !== root.context);
  } else if (root.context) {
    pushTopLevelContextObject(workInProgress, root.context, false);
  }
  pushHostContainer(workInProgress, root.containerInfo);
}
function updateHostRoot(current: null | Fiber, workInProgress: Fiber, renderLanes: Lanes) {
  pushHostRootContext(workInProgress);
  if (current === null) {
    throw new Error("Should have a current fiber. This is a bug in React.");
  }
  const nextProps = workInProgress.pendingProps;
  const prevState: RootState = workInProgress.memoizedState;
  const prevChildren = prevState.element;
  cloneUpdateQueue(current, workInProgress);
  processUpdateQueue(workInProgress, nextProps, null, renderLanes);
  const nextState: RootState = workInProgress.memoizedState;
  const root: FiberRoot = workInProgress.stateNode;
  pushRootTransition(workInProgress, root, renderLanes);
  if (enableTransitionTracing) {
    pushRootMarkerInstance(workInProgress);
  }
  suspendIfUpdateReadFromEntangledAsyncAction();
  const nextChildren = nextState.element;
  if (supportsHydration && prevState.isDehydrated) {
    const overrideState: RootState = {
      element: nextChildren,
      isDehydrated: false
    };
    const updateQueue: UpdateQueue<RootState> = workInProgress.updateQueue as any;
    updateQueue.baseState = overrideState;
    workInProgress.memoizedState = overrideState;
    if (workInProgress.flags & ForceClientRender) {
      return mountHostRootWithoutHydrating(current, workInProgress, nextChildren, renderLanes);
    } else if (nextChildren !== prevChildren) {
      const recoverableError = createCapturedValueAtFiber(new Error("This root received an early update, before anything was able " + "hydrate. Switched the entire root to client rendering."), workInProgress);
      queueHydrationError(recoverableError);
      return mountHostRootWithoutHydrating(current, workInProgress, nextChildren, renderLanes);
    } else {
      enterHydrationState(workInProgress);
      const child = mountChildFibers(workInProgress, null, nextChildren, renderLanes);
      workInProgress.child = child;
      let node = child;
      while (node) {
        node.flags = node.flags & ~Placement | Hydrating | PlacementDEV;
        node = node.sibling;
      }
    }
  } else {
    resetHydrationState();
    if (nextChildren === prevChildren) {
      return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
    }
    reconcileChildren(current, workInProgress, nextChildren, renderLanes);
  }
  return workInProgress.child;
}
function mountHostRootWithoutHydrating(current: Fiber, workInProgress: Fiber, nextChildren: ReactNodeList, renderLanes: Lanes) {
  resetHydrationState();
  workInProgress.flags |= ForceClientRender;
  reconcileChildren(current, workInProgress, nextChildren, renderLanes);
  return workInProgress.child;
}
function updateHostComponent(current: Fiber | null, workInProgress: Fiber, renderLanes: Lanes) {
  if (current === null) {
    tryToClaimNextHydratableInstance(workInProgress);
  }
  pushHostContext(workInProgress);
  const type = workInProgress.type;
  const nextProps = workInProgress.pendingProps;
  const prevProps = current !== null ? current.memoizedProps : null;
  let nextChildren = nextProps.children;
  const isDirectTextChild = shouldSetTextContent(type, nextProps);
  if (isDirectTextChild) {
    nextChildren = null;
  } else if (prevProps !== null && shouldSetTextContent(type, prevProps)) {
    workInProgress.flags |= ContentReset;
  }
  const memoizedState = workInProgress.memoizedState;
  if (memoizedState !== null) {
    const newState = renderTransitionAwareHostComponentWithHooks(current, workInProgress, renderLanes);
    if (isPrimaryRenderer) {
      HostTransitionContext._currentValue = newState;
    } else {
      HostTransitionContext._currentValue2 = newState;
    }
  }
  markRef(current, workInProgress);
  reconcileChildren(current, workInProgress, nextChildren, renderLanes);
  return workInProgress.child;
}
function updateHostHoistable(current: null | Fiber, workInProgress: Fiber, renderLanes: Lanes) {
  markRef(current, workInProgress);
  if (current === null) {
    const resource = getResource(workInProgress.type, null, workInProgress.pendingProps, null);
    if (resource) {
      workInProgress.memoizedState = resource;
    } else {
      if (!getIsHydrating()) {
        workInProgress.stateNode = createHoistableInstance(workInProgress.type, workInProgress.pendingProps, getRootHostContainer(), workInProgress);
      }
    }
  } else {
    workInProgress.memoizedState = getResource(workInProgress.type, current.memoizedProps, workInProgress.pendingProps, current.memoizedState);
  }
  return null;
}
function updateHostSingleton(current: Fiber | null, workInProgress: Fiber, renderLanes: Lanes) {
  pushHostContext(workInProgress);
  if (current === null) {
    claimHydratableSingleton(workInProgress);
  }
  const nextChildren = workInProgress.pendingProps.children;
  reconcileChildren(current, workInProgress, nextChildren, renderLanes);
  markRef(current, workInProgress);
  if (current === null) {
    workInProgress.flags |= LayoutStatic;
  }
  return workInProgress.child;
}
function updateHostText(current: null | Fiber, workInProgress: Fiber) {
  if (current === null) {
    tryToClaimNextHydratableTextInstance(workInProgress);
  }
  return null;
}
function mountLazyComponent(workInProgress: Fiber, elementType: any, renderLanes: Lanes) {
  const props = workInProgress.pendingProps;
  const lazyComponent: LazyComponentType<any, any> = elementType;
  let Component = resolveLazy(lazyComponent);
  if (__DEV__) {
    Component = resolveTypeForHotReloading(Component);
  }
  workInProgress.type = Component;
  if (typeof Component === "function") {
    if (isFunctionClassComponent(Component)) {
      const resolvedProps = resolveClassComponentProps(Component, props);
      workInProgress.tag = ClassComponent;
      return updateClassComponent(null, workInProgress, Component, resolvedProps, renderLanes);
    } else {
      workInProgress.tag = FunctionComponent;
      if (__DEV__) {
        validateFunctionComponentInDev(workInProgress, Component);
      }
      return updateFunctionComponent(null, workInProgress, Component, props, renderLanes);
    }
  } else if (Component !== undefined && Component !== null) {
    const $$typeof = Component.$$typeof;
    if ($$typeof === REACT_FORWARD_REF_TYPE) {
      workInProgress.tag = ForwardRef;
      return updateForwardRef(null, workInProgress, Component, props, renderLanes);
    } else if ($$typeof === REACT_MEMO_TYPE) {
      workInProgress.tag = MemoComponent;
      return updateMemoComponent(null, workInProgress, Component, props, renderLanes);
    } else if ($$typeof === REACT_CONTEXT_TYPE) {
      workInProgress.tag = ContextProvider;
      workInProgress.type = Component;
      return updateContextProvider(null, workInProgress, renderLanes);
    }
  }
  let hint = "";
  if (__DEV__) {
    if (Component !== null && typeof Component === "object" && Component.$$typeof === REACT_LAZY_TYPE) {
      hint = " Did you wrap a component in React.lazy() more than once?";
    }
  }
  const loggedComponent = getComponentNameFromType(Component) || Component;
  throw new Error(`Element type is invalid. Received a promise that resolves to: ${loggedComponent}. ` + `Lazy element type must resolve to a class or function.${hint}`);
}
function validateFunctionComponentInDev(workInProgress: Fiber, Component: any) {
  if (__DEV__) {
    if (Component && Component.childContextTypes) {
      console.error("childContextTypes cannot be defined on a function component.\n" + "  %s.childContextTypes = ...", Component.displayName || Component.name || "Component");
    }
    if (typeof Component.getDerivedStateFromProps === "function") {
      const componentName = getComponentNameFromType(Component) || "Unknown";
      if (!didWarnAboutGetDerivedStateOnFunctionComponent[componentName]) {
        console.error("%s: Function components do not support getDerivedStateFromProps.", componentName);
        didWarnAboutGetDerivedStateOnFunctionComponent[componentName] = true;
      }
    }
    if (typeof Component.contextType === "object" && Component.contextType !== null) {
      const componentName = getComponentNameFromType(Component) || "Unknown";
      if (!didWarnAboutContextTypeOnFunctionComponent[componentName]) {
        console.error("%s: Function components do not support contextType.", componentName);
        didWarnAboutContextTypeOnFunctionComponent[componentName] = true;
      }
    }
  }
}
const SUSPENDED_MARKER: SuspenseState = {
  dehydrated: null,
  treeContext: null,
  retryLane: NoLane,
  hydrationErrors: null,
  laneStorage: null
};
function mountSuspenseOffscreenState(renderLanes: Lanes): OffscreenState {
  return {
    baseLanes: renderLanes,
    deferredAction: getDeferredAction(null, renderLanes),
    laneStorage: getLaneStorageOfPosition()
  };
}
function updateSuspenseOffscreenState(prevOffscreenState: OffscreenState, renderLanes: Lanes): OffscreenState {
  return {
    baseLanes: mergeLanes(prevOffscreenState.baseLanes, renderLanes),
    deferredAction: getDeferredAction(prevOffscreenState, renderLanes),
    laneStorage: prevOffscreenState.laneStorage
  };
}
function shouldRemainOnFallback(current: null | Fiber, workInProgress: Fiber, renderLanes: Lanes) {
  if (current !== null) {
    const suspenseState: SuspenseState = current.memoizedState;
    if (suspenseState === null) {
      return false;
    }
  }
  const suspenseContext: SuspenseContext = suspenseStackCursor.current;
  return hasSuspenseListContext(suspenseContext, ForceSuspenseFallback as SuspenseContext);
}
function getRemainingWorkInPrimaryTree(current: Fiber | null, primaryTreeDidDefer: boolean, renderLanes: Lanes) {
  let remainingLanes = current !== null ? removeLanesExceptHiddenUpdates(current.childLanes, renderLanes) : NoLanes;
  if (primaryTreeDidDefer) {
    remainingLanes = mergeLanes(remainingLanes, peekDeferredLane());
  }
  return remainingLanes;
}
function updateSuspenseComponent(current: null | Fiber, workInProgress: Fiber, renderLanes: Lanes) {
  const nextProps: SuspenseProps = workInProgress.pendingProps;
  if (__DEV__) {
    if (shouldSuspend(workInProgress)) {
      workInProgress.flags |= DidCapture;
    }
    if (enableSuspenseThrottleConfig) {
      validateSuspenseThrottle(nextProps.unstable_throttle, "The `unstable_throttle` prop on <Suspense>");
    }
  }
  let showFallback = false;
  const didSuspend = (workInProgress.flags & DidCapture) !== NoFlags;
  if (didSuspend || shouldRemainOnFallback(current, workInProgress, renderLanes)) {
    showFallback = true;
    workInProgress.flags &= ~DidCapture;
  }
  const didPrimaryChildrenDefer = (workInProgress.flags & DidDefer) !== NoFlags;
  workInProgress.flags &= ~DidDefer;
  if (current === null) {
    if (getIsHydrating()) {
      if (showFallback) {
        pushPrimaryTreeSuspenseHandler(workInProgress);
      } else {
        pushFallbackTreeSuspenseHandler(workInProgress);
      }
      const dehydrated: SuspenseInstance = claimNextHydratableSuspenseInstance(workInProgress);
      return mountDehydratedSuspenseComponent(workInProgress, dehydrated, renderLanes);
    }
    const nextPrimaryChildren = nextProps.children;
    const nextFallbackChildren = nextProps.fallback;
    if (showFallback) {
      pushFallbackTreeSuspenseHandler(workInProgress);
      mountSuspenseFallbackChildren(workInProgress, nextPrimaryChildren, nextFallbackChildren, renderLanes);
      const primaryChildFragment: Fiber = workInProgress.child as any;
      primaryChildFragment.memoizedState = mountSuspenseOffscreenState(renderLanes);
      primaryChildFragment.childLanes = getRemainingWorkInPrimaryTree(current, didPrimaryChildrenDefer, renderLanes);
      workInProgress.memoizedState = SUSPENDED_MARKER;
      if (enableTransitionTracing) {
        const currentTransitions = getPendingTransitions();
        if (currentTransitions !== null) {
          const parentMarkerInstances = getMarkerInstances();
          const offscreenQueue: OffscreenQueue | null = primaryChildFragment.updateQueue as any;
          if (offscreenQueue === null) {
            const newOffscreenQueue: OffscreenQueue = {
              transitions: currentTransitions,
              markerInstances: parentMarkerInstances,
              retryQueue: null
            };
            primaryChildFragment.updateQueue = newOffscreenQueue;
          } else {
            offscreenQueue.transitions = currentTransitions;
            offscreenQueue.markerInstances = parentMarkerInstances;
          }
        }
      }
      return bailoutOffscreenComponent(null, primaryChildFragment);
    } else if (enableCPUSuspense && nextProps.defer === true) {
      pushFallbackTreeSuspenseHandler(workInProgress);
      mountSuspenseFallbackChildren(workInProgress, nextPrimaryChildren, nextFallbackChildren, renderLanes);
      const primaryChildFragment: Fiber = workInProgress.child as any;
      primaryChildFragment.memoizedState = mountSuspenseOffscreenState(renderLanes);
      primaryChildFragment.childLanes = getRemainingWorkInPrimaryTree(current, didPrimaryChildrenDefer, renderLanes);
      workInProgress.memoizedState = SUSPENDED_MARKER;
      workInProgress.lanes = SomeRetryLane;
      return bailoutOffscreenComponent(null, primaryChildFragment);
    } else {
      pushPrimaryTreeSuspenseHandler(workInProgress);
      return mountSuspensePrimaryChildren(workInProgress, nextPrimaryChildren, renderLanes);
    }
  } else {
    const prevState: null | SuspenseState = current.memoizedState;
    if (prevState !== null) {
      const dehydrated = prevState.dehydrated;
      if (dehydrated !== null) {
        return updateDehydratedSuspenseComponent(current, workInProgress, didSuspend, didPrimaryChildrenDefer, nextProps, dehydrated, prevState, renderLanes);
      }
    }
    if (enableSuspenseThrottleConfig && !showFallback && prevState !== null && !isCurrentTreeHidden() && shouldThrottleSuspenseReveal(workInProgress)) {
      workInProgress.lanes = mergeLanes(workInProgress.lanes, pickArbitraryLane(renderLanes));
      showFallback = true;
    }
    if (showFallback) {
      pushFallbackTreeSuspenseHandler(workInProgress);
      const nextFallbackChildren = nextProps.fallback;
      const nextPrimaryChildren = nextProps.children;
      updateSuspenseFallbackChildren(current, workInProgress, nextPrimaryChildren, nextFallbackChildren, renderLanes);
      const primaryChildFragment: Fiber = workInProgress.child as any;
      const currentPrimaryChildFragment: Fiber = current.child as any;
      const prevOffscreenState: OffscreenState | null = currentPrimaryChildFragment.memoizedState;
      primaryChildFragment.memoizedState = prevOffscreenState === null ? mountSuspenseOffscreenState(renderLanes) : updateSuspenseOffscreenState(prevOffscreenState, renderLanes);
      if (enableTransitionTracing) {
        const currentTransitions = getPendingTransitions();
        if (currentTransitions !== null) {
          const parentMarkerInstances = getMarkerInstances();
          const offscreenQueue: OffscreenQueue | null = primaryChildFragment.updateQueue as any;
          const currentOffscreenQueue: OffscreenQueue | null = current.updateQueue as any;
          if (offscreenQueue === null) {
            const newOffscreenQueue: OffscreenQueue = {
              transitions: currentTransitions,
              markerInstances: parentMarkerInstances,
              retryQueue: null
            };
            primaryChildFragment.updateQueue = newOffscreenQueue;
          } else if (offscreenQueue === currentOffscreenQueue) {
            const newOffscreenQueue: OffscreenQueue = {
              transitions: currentTransitions,
              markerInstances: parentMarkerInstances,
              retryQueue: currentOffscreenQueue !== null ? currentOffscreenQueue.retryQueue : null
            };
            primaryChildFragment.updateQueue = newOffscreenQueue;
          } else {
            offscreenQueue.transitions = currentTransitions;
            offscreenQueue.markerInstances = parentMarkerInstances;
          }
        }
      }
      propagateParentContextChangesToDeferredTree(currentPrimaryChildFragment, primaryChildFragment, renderLanes);
      primaryChildFragment.childLanes = getRemainingWorkInPrimaryTree(current, didPrimaryChildrenDefer, renderLanes);
      workInProgress.memoizedState = SUSPENDED_MARKER;
      return bailoutOffscreenComponent(current.child, primaryChildFragment);
    } else {
      if (prevState !== null && includesOnlyRetries(renderLanes) && includesSomeLane(renderLanes, current.lanes)) {
        markRenderDerivedCause(workInProgress);
      }
      pushPrimaryTreeSuspenseHandler(workInProgress);
      const nextPrimaryChildren = nextProps.children;
      const primaryChildFragment = updateSuspensePrimaryChildren(current, workInProgress, nextPrimaryChildren, renderLanes);
      workInProgress.memoizedState = null;
      return primaryChildFragment;
    }
  }
}
function mountSuspensePrimaryChildren(workInProgress: Fiber, primaryChildren: $FlowFixMe, renderLanes: Lanes) {
  const mode = workInProgress.mode;
  const primaryChildProps: OffscreenProps = {
    mode: "visible",
    children: primaryChildren
  };
  const primaryChildFragment = mountWorkInProgressOffscreenFiber(primaryChildProps, mode, renderLanes);
  primaryChildFragment.return = workInProgress;
  workInProgress.child = primaryChildFragment;
  return primaryChildFragment;
}
function mountSuspenseFallbackChildren(workInProgress: Fiber, primaryChildren: $FlowFixMe, fallbackChildren: $FlowFixMe, renderLanes: Lanes) {
  const mode = workInProgress.mode;
  const primaryChildProps: OffscreenProps = {
    mode: "hidden",
    children: primaryChildren
  };
  const primaryChildFragment = mountWorkInProgressOffscreenFiber(primaryChildProps, mode, NoLanes);
  const fallbackChildFragment = createFiberFromFragment(fallbackChildren, mode, renderLanes, null);
  primaryChildFragment.return = workInProgress;
  fallbackChildFragment.return = workInProgress;
  primaryChildFragment.sibling = fallbackChildFragment;
  workInProgress.child = primaryChildFragment;
  return fallbackChildFragment;
}
function mountWorkInProgressOffscreenFiber(offscreenProps: OffscreenProps, mode: TypeOfMode, renderLanes: Lanes) {
  return createFiberFromOffscreen(offscreenProps, mode, NoLanes, null);
}
function updateWorkInProgressOffscreenFiber(current: Fiber, offscreenProps: OffscreenProps) {
  return createWorkInProgress(current, offscreenProps);
}
function updateSuspensePrimaryChildren(current: Fiber, workInProgress: Fiber, primaryChildren: $FlowFixMe, renderLanes: Lanes) {
  const currentPrimaryChildFragment: Fiber = current.child as any;
  const currentFallbackChildFragment: Fiber | null = currentPrimaryChildFragment.sibling;
  const primaryChildFragment = updateWorkInProgressOffscreenFiber(currentPrimaryChildFragment, {
    mode: "visible",
    children: primaryChildren
  });
  primaryChildFragment.return = workInProgress;
  primaryChildFragment.sibling = null;
  if (currentFallbackChildFragment !== null) {
    const deletions = workInProgress.deletions;
    if (deletions === null) {
      workInProgress.deletions = [currentFallbackChildFragment];
      workInProgress.flags |= ChildDeletion;
    } else {
      deletions.push(currentFallbackChildFragment);
    }
  }
  workInProgress.child = primaryChildFragment;
  return primaryChildFragment;
}
function updateSuspenseFallbackChildren(current: Fiber, workInProgress: Fiber, primaryChildren: $FlowFixMe, fallbackChildren: $FlowFixMe, renderLanes: Lanes) {
  const mode = workInProgress.mode;
  const currentPrimaryChildFragment: Fiber = current.child as any;
  const currentFallbackChildFragment: Fiber | null = currentPrimaryChildFragment.sibling;
  const primaryChildProps: OffscreenProps = {
    mode: "hidden",
    children: primaryChildren
  };
  const primaryChildFragment = updateWorkInProgressOffscreenFiber(currentPrimaryChildFragment, primaryChildProps);
  primaryChildFragment.subtreeFlags = currentPrimaryChildFragment.subtreeFlags & StaticMask;
  let fallbackChildFragment;
  if (currentFallbackChildFragment !== null) {
    fallbackChildFragment = createWorkInProgress(currentFallbackChildFragment, fallbackChildren);
  } else {
    fallbackChildFragment = createFiberFromFragment(fallbackChildren, mode, renderLanes, null);
    fallbackChildFragment.flags |= Placement;
  }
  fallbackChildFragment.return = workInProgress;
  primaryChildFragment.return = workInProgress;
  primaryChildFragment.sibling = fallbackChildFragment;
  workInProgress.child = primaryChildFragment;
  return bailoutOffscreenComponent(null, primaryChildFragment);
}
function retrySuspenseComponentWithoutHydrating(current: Fiber, workInProgress: Fiber, renderLanes: Lanes) {
  reconcileChildFibers(workInProgress, current.child, null, renderLanes);
  const nextProps = workInProgress.pendingProps;
  const primaryChildren = nextProps.children;
  const primaryChildFragment = mountSuspensePrimaryChildren(workInProgress, primaryChildren, renderLanes);
  primaryChildFragment.flags |= Placement;
  workInProgress.memoizedState = null;
  return primaryChildFragment;
}
function mountSuspenseFallbackAfterRetryWithoutHydrating(current: Fiber, workInProgress: Fiber, primaryChildren: $FlowFixMe, fallbackChildren: $FlowFixMe, renderLanes: Lanes) {
  const fiberMode = workInProgress.mode;
  const primaryChildProps: OffscreenProps = {
    mode: "visible",
    children: primaryChildren
  };
  const primaryChildFragment = mountWorkInProgressOffscreenFiber(primaryChildProps, fiberMode, NoLanes);
  const fallbackChildFragment = createFiberFromFragment(fallbackChildren, fiberMode, renderLanes, null);
  fallbackChildFragment.flags |= Placement;
  primaryChildFragment.return = workInProgress;
  fallbackChildFragment.return = workInProgress;
  primaryChildFragment.sibling = fallbackChildFragment;
  workInProgress.child = primaryChildFragment;
  reconcileChildFibers(workInProgress, current.child, null, renderLanes);
  return fallbackChildFragment;
}
function mountDehydratedSuspenseComponent(workInProgress: Fiber, suspenseInstance: SuspenseInstance, renderLanes: Lanes): null | Fiber {
  if (isSuspenseInstanceFallback(suspenseInstance)) {
    workInProgress.lanes = laneToLanes(DefaultLane);
  } else {
    workInProgress.lanes = laneToLanes(OffscreenLane);
  }
  return null;
}
function updateDehydratedSuspenseComponent(current: Fiber, workInProgress: Fiber, didSuspend: boolean, didPrimaryChildrenDefer: boolean, nextProps: SuspenseProps, suspenseInstance: SuspenseInstance, suspenseState: SuspenseState, renderLanes: Lanes): null | Fiber {
  if (!didSuspend) {
    pushPrimaryTreeSuspenseHandler(workInProgress);
    warnIfHydrating();
    if (includesSomeLane(renderLanes, OffscreenLane as Lane)) {
      markRenderDerivedCause(workInProgress);
    }
    if (isSuspenseInstanceFallback(suspenseInstance)) {
      let digest: string | null | undefined;
      let message;
      let stack: any = null;
      let componentStack: any = null;
      if (__DEV__) {
        ({
          digest,
          message,
          stack,
          componentStack
        } = getSuspenseInstanceFallbackErrorDetails(suspenseInstance));
      } else {
        ({
          digest
        } = getSuspenseInstanceFallbackErrorDetails(suspenseInstance));
      }
      if (digest !== REACT_RECOVERABLE_DIGEST) {
        let error: Error;
        if (__DEV__ && message) {
          error = new Error(message);
        } else {
          error = new Error("The server could not finish this Suspense boundary, likely " + "due to an error during server rendering. " + "Switched to client rendering.");
        }
        error.stack = __DEV__ && stack || "";
        (error as any).digest = digest;
        const capturedValue = createCapturedValueFromError(error, componentStack === undefined ? null : componentStack);
        queueHydrationError(capturedValue);
      }
      return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
    }
    if (!didReceiveUpdate) {
      lazilyPropagateParentContextChanges(current, workInProgress, renderLanes);
    }
    const hasContextChanged = includesSomeLane(renderLanes, current.childLanes);
    if (didReceiveUpdate || hasContextChanged) {
      if (isCurrentTreeHidden()) {
        return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
      }
      const root = getWorkInProgressRoot();
      if (root !== null) {
        const attemptHydrationAtLane = getBumpedLaneForHydration(root, renderLanes);
        if (attemptHydrationAtLane !== NoLane && attemptHydrationAtLane !== suspenseState.retryLane) {
          suspenseState.retryLane = attemptHydrationAtLane;
          enqueueConcurrentRenderForLane(current, attemptHydrationAtLane);
          scheduleUpdateOnFiber(root, current, attemptHydrationAtLane);
          throw SelectiveHydrationException;
        } else {}
      }
      if (isSuspenseInstancePending(suspenseInstance)) {} else {
        renderDidSuspendDelayIfPossible();
      }
      return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
    } else if (isSuspenseInstancePending(suspenseInstance)) {
      workInProgress.flags |= DidCapture | Callback;
      workInProgress.child = current.child;
      return null;
    } else {
      reenterHydrationStateFromDehydratedSuspenseInstance(workInProgress, suspenseInstance, suspenseState.treeContext);
      const primaryChildren = nextProps.children;
      const primaryChildFragment = mountSuspensePrimaryChildren(workInProgress, primaryChildren, renderLanes);
      primaryChildFragment.flags |= Hydrating | PlacementDEV;
      return primaryChildFragment;
    }
  } else {
    if (workInProgress.flags & ForceClientRender) {
      pushPrimaryTreeSuspenseHandler(workInProgress);
      workInProgress.flags &= ~ForceClientRender;
      return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
    } else if (workInProgress.memoizedState as null | SuspenseState !== null) {
      pushFallbackTreeSuspenseHandler(workInProgress);
      workInProgress.child = current.child;
      workInProgress.flags |= DidCapture;
      return null;
    } else {
      pushFallbackTreeSuspenseHandler(workInProgress);
      const nextPrimaryChildren = nextProps.children;
      const nextFallbackChildren = nextProps.fallback;
      mountSuspenseFallbackAfterRetryWithoutHydrating(current, workInProgress, nextPrimaryChildren, nextFallbackChildren, renderLanes);
      const primaryChildFragment: Fiber = workInProgress.child as any;
      primaryChildFragment.memoizedState = mountSuspenseOffscreenState(renderLanes);
      primaryChildFragment.childLanes = getRemainingWorkInPrimaryTree(current, didPrimaryChildrenDefer, renderLanes);
      workInProgress.memoizedState = SUSPENDED_MARKER;
      return bailoutOffscreenComponent(null, primaryChildFragment);
    }
  }
}
function scheduleSuspenseWorkOnFiber(fiber: Fiber, renderLanes: Lanes, propagationRoot: Fiber) {
  fiber.lanes = mergeLanes(fiber.lanes, renderLanes);
  const alternate = fiber.alternate;
  if (alternate !== null) {
    alternate.lanes = mergeLanes(alternate.lanes, renderLanes);
  }
  scheduleContextWorkOnParentPath(fiber.return, renderLanes, propagationRoot);
}
function propagateSuspenseContextChange(workInProgress: Fiber, firstChild: null | Fiber, renderLanes: Lanes): void {
  let node = firstChild;
  while (node !== null) {
    if (node.tag === SuspenseComponent) {
      const state: SuspenseState | null = node.memoizedState;
      if (state !== null) {
        scheduleSuspenseWorkOnFiber(node, renderLanes, workInProgress);
      }
    } else if (node.tag === SuspenseListComponent) {
      scheduleSuspenseWorkOnFiber(node, renderLanes, workInProgress);
    } else if (node.child !== null) {
      node.child.return = node;
      node = node.child;
      continue;
    }
    if (node === workInProgress) {
      return;
    }
    while (node.sibling === null) {
      if (node.return === null || node.return === workInProgress) {
        return;
      }
      node = node.return;
    }
    node.sibling.return = node.return;
    node = node.sibling;
  }
}
function findLastContentRow(firstChild: null | Fiber): null | Fiber {
  let row = firstChild;
  let lastContentRow: null | Fiber = null;
  while (row !== null) {
    const currentRow = row.alternate;
    if (currentRow !== null && findFirstSuspended(currentRow) === null) {
      lastContentRow = row;
    }
    row = row.sibling;
  }
  return lastContentRow;
}
function validateRevealOrder(revealOrder: SuspenseListRevealOrder) {
  if (__DEV__) {
    const cacheKey = revealOrder == null ? "null" : revealOrder;
    if (revealOrder != null && revealOrder !== "forwards" && revealOrder !== "backwards" && revealOrder !== "unstable_legacy-backwards" && revealOrder !== "together" && revealOrder !== "independent" && !didWarnAboutRevealOrder[cacheKey]) {
      didWarnAboutRevealOrder[cacheKey] = true;
      if (typeof revealOrder === "string") {
        switch (revealOrder.toLowerCase()) {
          case "together":
          case "forwards":
          case "backwards":
          case "independent":
            {
              console.error("\"%s\" is not a valid value for revealOrder on <SuspenseList />. " + "Use lowercase \"%s\" instead.", revealOrder, revealOrder.toLowerCase());
              break;
            }
          case "forward":
          case "backward":
            {
              console.error("\"%s\" is not a valid value for revealOrder on <SuspenseList />. " + "React uses the -s suffix in the spelling. Use \"%ss\" instead.", revealOrder, revealOrder.toLowerCase());
              break;
            }
          default:
            console.error("\"%s\" is not a supported revealOrder on <SuspenseList />. " + "Did you mean \"independent\", \"together\", \"forwards\" or \"backwards\"?", revealOrder);
            break;
        }
      } else {
        console.error("%s is not a supported value for revealOrder on <SuspenseList />. " + "Did you mean \"independent\", \"together\", \"forwards\" or \"backwards\"?", revealOrder);
      }
    }
  }
}
function validateTailOptions(tailMode: SuspenseListTailMode, revealOrder: SuspenseListRevealOrder) {
  if (__DEV__) {
    const cacheKey = tailMode == null ? "null" : tailMode;
    if (!didWarnAboutTailOptions[cacheKey]) {
      if (tailMode == null) {} else if (tailMode !== "visible" && tailMode !== "collapsed" && tailMode !== "hidden") {
        didWarnAboutTailOptions[cacheKey] = true;
        console.error("\"%s\" is not a supported value for tail on <SuspenseList />. " + "Did you mean \"visible\", \"collapsed\" or \"hidden\"?", tailMode);
      } else if (revealOrder != null && revealOrder !== "forwards" && revealOrder !== "backwards" && revealOrder !== "unstable_legacy-backwards") {
        didWarnAboutTailOptions[cacheKey] = true;
        console.error("<SuspenseList tail=\"%s\" /> is only valid if revealOrder is " + "\"forwards\" (default) or \"backwards\". " + "Did you mean to specify revealOrder=\"forwards\"?", tailMode);
      }
    }
  }
}
function initSuspenseListRenderState(workInProgress: Fiber, isBackwards: boolean, tail: null | Fiber, lastContentRow: null | Fiber, tailMode: SuspenseListTailMode, treeForkCount: number): void {
  const renderState: null | SuspenseListRenderState = workInProgress.memoizedState;
  if (renderState === null) {
    workInProgress.memoizedState = {
      laneStorage: null,
      isBackwards: isBackwards,
      rendering: null,
      renderingStartTime: 0,
      last: lastContentRow,
      tail: tail,
      tailMode: tailMode,
      treeForkCount: treeForkCount
    } as SuspenseListRenderState;
  } else {
    renderState.isBackwards = isBackwards;
    renderState.rendering = null;
    renderState.renderingStartTime = 0;
    renderState.last = lastContentRow;
    renderState.tail = tail;
    renderState.tailMode = tailMode;
    renderState.treeForkCount = treeForkCount;
  }
}
function reverseChildren(fiber: Fiber): void {
  let row = fiber.child;
  fiber.child = null;
  while (row !== null) {
    const nextRow = row.sibling;
    row.sibling = fiber.child;
    fiber.child = row;
    row = nextRow;
  }
}
function updateSuspenseListComponent(current: Fiber | null, workInProgress: Fiber, renderLanes: Lanes) {
  const nextProps: SuspenseListProps = workInProgress.pendingProps;
  const revealOrder: SuspenseListRevealOrder = nextProps.revealOrder;
  const tailMode: SuspenseListTailMode = nextProps.tail;
  const newChildren = nextProps.children;
  let suspenseContext: SuspenseContext = suspenseStackCursor.current;
  if (workInProgress.flags & DidCapture) {
    pushSuspenseListContext(workInProgress, suspenseContext);
    return null;
  }
  const shouldForceFallback = hasSuspenseListContext(suspenseContext, ForceSuspenseFallback as SuspenseContext);
  if (shouldForceFallback) {
    suspenseContext = setShallowSuspenseListContext(suspenseContext, ForceSuspenseFallback);
    workInProgress.flags |= DidCapture;
  } else {
    suspenseContext = setDefaultShallowSuspenseListContext(suspenseContext);
  }
  pushSuspenseListContext(workInProgress, suspenseContext);
  validateRevealOrder(revealOrder);
  validateTailOptions(tailMode, revealOrder);
  validateSuspenseListChildren(newChildren, revealOrder);
  if (revealOrder === "backwards" && current !== null) {
    reverseChildren(current);
    reconcileChildren(current, workInProgress, newChildren, renderLanes);
    reverseChildren(current);
  } else {
    reconcileChildren(current, workInProgress, newChildren, renderLanes);
  }
  const treeForkCount = getIsHydrating() ? getForksAtLevel(workInProgress) : 0;
  if (!shouldForceFallback) {
    const didSuspendBefore = current !== null && (current.flags & DidCapture) !== NoFlags;
    if (didSuspendBefore) {
      if (enableSuspenseThrottleConfig && revealOrder === "together") {
        markSuspenseListRetry();
      }
      propagateSuspenseContextChange(workInProgress, workInProgress.child, renderLanes);
    }
  }
  switch (revealOrder) {
    case "backwards":
      {
        const lastContentRow = findLastContentRow(workInProgress.child);
        let tail;
        if (lastContentRow === null) {
          tail = workInProgress.child;
          workInProgress.child = null;
        } else {
          tail = lastContentRow.sibling;
          lastContentRow.sibling = null;
          reverseChildren(workInProgress);
        }
        initSuspenseListRenderState(workInProgress, true, tail, null, tailMode, treeForkCount);
        break;
      }
    case "unstable_legacy-backwards":
      {
        let tail: any = null;
        let row = workInProgress.child;
        workInProgress.child = null;
        while (row !== null) {
          const currentRow = row.alternate;
          if (currentRow !== null && findFirstSuspended(currentRow) === null) {
            workInProgress.child = row;
            break;
          }
          const nextRow = row.sibling;
          row.sibling = tail;
          tail = row;
          row = nextRow;
        }
        initSuspenseListRenderState(workInProgress, true, tail, null, tailMode, treeForkCount);
        break;
      }
    case "together":
      {
        initSuspenseListRenderState(workInProgress, false, null, null, undefined, treeForkCount);
        break;
      }
    case "independent":
      {
        workInProgress.memoizedState = null;
        break;
      }
    case "forwards":
    default:
      {
        const lastContentRow = findLastContentRow(workInProgress.child);
        let tail;
        if (lastContentRow === null) {
          tail = workInProgress.child;
          workInProgress.child = null;
        } else {
          tail = lastContentRow.sibling;
          lastContentRow.sibling = null;
        }
        initSuspenseListRenderState(workInProgress, false, tail, lastContentRow, tailMode, treeForkCount);
        break;
      }
  }
  return workInProgress.child;
}
function updateViewTransition(current: Fiber | null, workInProgress: Fiber, renderLanes: Lanes) {
  if (workInProgress.stateNode === null) {
    const instance: ViewTransitionState = {
      autoName: null,
      paired: null,
      clones: null,
      ref: null
    };
    workInProgress.stateNode = instance;
  }
  const pendingProps: ViewTransitionProps = workInProgress.pendingProps;
  if (pendingProps.name != null && pendingProps.name !== "auto") {
    workInProgress.flags |= current === null ? ViewTransitionNamedMount | ViewTransitionNamedStatic : ViewTransitionNamedStatic;
  } else {
    if (getIsHydrating()) {
      pushMaterializedTreeId(workInProgress);
    }
  }
  if (__DEV__) {
    const viewProps: Record<string, any> = pendingProps as any;
    if (viewProps.className !== undefined) {
      const example = typeof viewProps.className === "string" ? JSON.stringify(viewProps.className) : "{...}";
      if (!didWarnAboutClassNameOnViewTransition[example]) {
        didWarnAboutClassNameOnViewTransition[example] = true;
        console.error("<ViewTransition> doesn't accept a \"className\" prop. It has been renamed to \"default\".\n" + "-   <ViewTransition className=%s>\n" + "+   <ViewTransition default=%s>", example, example);
      }
    }
  }
  if (current !== null && current.memoizedProps.name !== pendingProps.name) {
    workInProgress.flags |= Ref | RefStatic;
  } else {
    markRef(current, workInProgress);
  }
  const nextChildren = pendingProps.children;
  reconcileChildren(current, workInProgress, nextChildren, renderLanes);
  return workInProgress.child;
}
function updatePortalComponent(current: Fiber | null, workInProgress: Fiber, renderLanes: Lanes) {
  pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
  const nextChildren = workInProgress.pendingProps;
  if (current === null) {
    workInProgress.child = reconcileChildFibers(workInProgress, null, nextChildren, renderLanes);
  } else {
    reconcileChildren(current, workInProgress, nextChildren, renderLanes);
  }
  return workInProgress.child;
}
let hasWarnedAboutUsingNoValuePropOnContextProvider = false;
function updateContextProvider(current: Fiber | null, workInProgress: Fiber, renderLanes: Lanes) {
  const context: ReactContext<any> = workInProgress.type;
  const newProps = workInProgress.pendingProps;
  const newValue = newProps.value;
  if (__DEV__) {
    if (!("value" in newProps)) {
      if (!hasWarnedAboutUsingNoValuePropOnContextProvider) {
        hasWarnedAboutUsingNoValuePropOnContextProvider = true;
        console.error("The `value` prop is required for the `<Context.Provider>`. Did you misspell it or forget to pass it?");
      }
    }
  }
  pushProvider(workInProgress, context, newValue);
  const newChildren = newProps.children;
  reconcileChildren(current, workInProgress, newChildren, renderLanes);
  return workInProgress.child;
}
function updateContextConsumer(current: Fiber | null, workInProgress: Fiber, renderLanes: Lanes) {
  const consumerType: ReactConsumerType<any> = workInProgress.type;
  const context: ReactContext<any> = consumerType._context;
  const newProps = workInProgress.pendingProps;
  const render = newProps.children;
  if (__DEV__) {
    if (typeof render !== "function") {
      console.error("A context consumer was rendered with multiple children, or a child " + "that isn't a function. A context consumer expects a single child " + "that is a function. If you did pass a function, make sure there " + "is no trailing or leading whitespace around it.");
    }
  }
  prepareToReadContext(workInProgress, renderLanes);
  const newValue = readContext(context);
  if (enableSchedulingProfiler) {
    markComponentRenderStarted(workInProgress);
  }
  let newChildren;
  if (__DEV__) {
    newChildren = callComponentInDEV(render, newValue, undefined);
  } else {
    newChildren = render(newValue);
  }
  if (enableSchedulingProfiler) {
    markComponentRenderStopped();
  }
  workInProgress.flags |= PerformedWork;
  reconcileChildren(current, workInProgress, newChildren, renderLanes);
  return workInProgress.child;
}
function updateScopeComponent(current: null | Fiber, workInProgress: Fiber, renderLanes: Lanes) {
  const nextProps = workInProgress.pendingProps;
  const nextChildren = nextProps.children;
  markRef(current, workInProgress);
  reconcileChildren(current, workInProgress, nextChildren, renderLanes);
  return workInProgress.child;
}
export function markWorkInProgressReceivedUpdate() {
  didReceiveUpdate = true;
}
export function checkIfWorkInProgressReceivedUpdate(): boolean {
  return didReceiveUpdate;
}
function bailoutOnAlreadyFinishedWork(current: Fiber | null, workInProgress: Fiber, renderLanes: Lanes): Fiber | null {
  if (current !== null) {
    workInProgress.dependencies = current.dependencies;
  }
  if (enableProfilerTimer) {
    stopProfilerTimerIfRunning(workInProgress);
  }
  markSkippedUpdateLanes(workInProgress.lanes);
  if (!includesSomeLane(renderLanes, workInProgress.childLanes)) {
    if (current !== null) {
      lazilyPropagateParentContextChanges(current, workInProgress, renderLanes);
      if (!includesSomeLane(renderLanes, workInProgress.childLanes)) {
        return null;
      }
    } else {
      return null;
    }
  }
  cloneChildFibers(current, workInProgress);
  return workInProgress.child;
}
function remountFiber(current: Fiber, oldWorkInProgress: Fiber, newWorkInProgress: Fiber): Fiber | null {
  if (__DEV__) {
    const returnFiber = oldWorkInProgress.return;
    if (returnFiber === null) {
      throw new Error("Cannot swap the root fiber.");
    }
    current.alternate = null;
    oldWorkInProgress.alternate = null;
    newWorkInProgress.index = oldWorkInProgress.index;
    newWorkInProgress.sibling = oldWorkInProgress.sibling;
    newWorkInProgress.return = oldWorkInProgress.return;
    newWorkInProgress.ref = oldWorkInProgress.ref;
    if (__DEV__) {
      newWorkInProgress._debugInfo = oldWorkInProgress._debugInfo;
    }
    if (oldWorkInProgress === returnFiber.child) {
      returnFiber.child = newWorkInProgress;
    } else {
      let prevSibling = returnFiber.child;
      if (prevSibling === null) {
        throw new Error("Expected parent to have a child.");
      }
      while (prevSibling.sibling !== oldWorkInProgress) {
        prevSibling = prevSibling.sibling;
        if (prevSibling === null) {
          throw new Error("Expected to find the previous sibling.");
        }
      }
      prevSibling.sibling = newWorkInProgress;
    }
    const deletions = returnFiber.deletions;
    if (deletions === null) {
      returnFiber.deletions = [current];
      returnFiber.flags |= ChildDeletion;
    } else {
      deletions.push(current);
    }
    newWorkInProgress.flags |= Placement | PlacementDEV;
    return newWorkInProgress;
  } else {
    throw new Error("Did not expect this call in production. " + "This is a bug in React. Please file an issue.");
  }
}
function checkScheduledUpdateOrContext(current: Fiber, renderLanes: Lanes): boolean {
  const updateLanes = current.lanes;
  if (includesSomeLane(updateLanes, renderLanes)) {
    return true;
  }
  const dependencies = current.dependencies;
  if (dependencies !== null && checkIfContextChanged(dependencies)) {
    return true;
  }
  return false;
}
function attemptEarlyBailoutIfNoScheduledUpdate(current: Fiber, workInProgress: Fiber, renderLanes: Lanes) {
  switch (workInProgress.tag) {
    case HostRoot:
      {
        pushHostRootContext(workInProgress);
        const root: FiberRoot = workInProgress.stateNode;
        pushRootTransition(workInProgress, root, renderLanes);
        if (enableTransitionTracing) {
          pushRootMarkerInstance(workInProgress);
        }
        resetHydrationState();
        break;
      }
    case HostSingleton:
    case HostComponent:
      pushHostContext(workInProgress);
      break;
    case ClassComponent:
      {
        const Component = workInProgress.type;
        if (isLegacyContextProvider(Component)) {
          pushLegacyContextProvider(workInProgress);
        }
        break;
      }
    case HostPortal:
      pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
      break;
    case ContextProvider:
      {
        const newValue = workInProgress.memoizedProps.value;
        const context: ReactContext<any> = workInProgress.type;
        pushProvider(workInProgress, context, newValue);
        break;
      }
    case Profiler:
      if (enableProfilerTimer) {
        const hasChildWork = includesSomeLane(renderLanes, workInProgress.childLanes);
        if (hasChildWork) {
          workInProgress.flags |= Update;
        }
        if (enableProfilerCommitHooks) {
          workInProgress.flags |= Passive;
          const stateNode = workInProgress.stateNode;
          stateNode.effectDuration = -0;
          stateNode.passiveEffectDuration = -0;
        }
      }
      break;
    case ActivityComponent:
      {
        const state: ActivityState | null = workInProgress.memoizedState;
        if (state !== null) {
          workInProgress.flags |= DidCapture;
          pushDehydratedActivitySuspenseHandler(workInProgress);
          return null;
        }
        break;
      }
    case SuspenseComponent:
      {
        const state: SuspenseState | null = workInProgress.memoizedState;
        if (state !== null) {
          if (state.dehydrated !== null) {
            pushPrimaryTreeSuspenseHandler(workInProgress);
            workInProgress.flags |= DidCapture;
            return null;
          }
          const contextChanged = lazilyPropagateParentContextChanges(current, workInProgress, renderLanes);
          const primaryChildFragment: Fiber = workInProgress.child as any;
          const primaryChildLanes = primaryChildFragment.childLanes;
          if (contextChanged || includesSomeLane(renderLanes, primaryChildLanes)) {
            return updateSuspenseComponent(current, workInProgress, renderLanes);
          } else {
            pushPrimaryTreeSuspenseHandler(workInProgress);
            const child = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
            if (child !== null) {
              return child.sibling;
            } else {
              return null;
            }
          }
        } else {
          pushPrimaryTreeSuspenseHandler(workInProgress);
        }
        break;
      }
    case SuspenseListComponent:
      {
        if (workInProgress.flags & DidCapture) {
          return updateSuspenseListComponent(current, workInProgress, renderLanes);
        }
        const didSuspendBefore = (current.flags & DidCapture) !== NoFlags;
        let hasChildWork = includesSomeLane(renderLanes, workInProgress.childLanes);
        if (!hasChildWork) {
          lazilyPropagateParentContextChanges(current, workInProgress, renderLanes);
          hasChildWork = includesSomeLane(renderLanes, workInProgress.childLanes);
        }
        if (didSuspendBefore) {
          if (hasChildWork) {
            return updateSuspenseListComponent(current, workInProgress, renderLanes);
          }
          workInProgress.flags |= DidCapture;
        }
        const renderState = workInProgress.memoizedState;
        if (renderState !== null) {
          renderState.rendering = null;
          renderState.tail = null;
          renderState.lastEffect = null;
        }
        pushSuspenseListContext(workInProgress, suspenseStackCursor.current);
        if (hasChildWork) {
          break;
        } else {
          return null;
        }
      }
    case OffscreenComponent:
      {
        workInProgress.lanes = NoLanes;
        return updateOffscreenComponent(current, workInProgress, renderLanes, workInProgress.pendingProps);
      }
    case TracingMarkerComponent:
      {
        if (enableTransitionTracing) {
          const instance: TracingMarkerInstance | null = workInProgress.stateNode;
          if (instance !== null) {
            pushMarkerInstance(workInProgress, instance);
          }
          break;
        }
      }
    case LegacyHiddenComponent:
      {
        if (enableLegacyHidden) {
          workInProgress.lanes = NoLanes;
          return updateLegacyHiddenComponent(current, workInProgress, renderLanes);
        }
      }
  }
  return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
}
function beginWork(current: Fiber | null, workInProgress: Fiber, renderLanes: Lanes): Fiber | null {
  if (__DEV__) {
    if (workInProgress._debugNeedsRemount && current !== null) {
      const copiedFiber = createFiberFromTypeAndProps(resolveTypeForHotReloading(workInProgress.elementType), workInProgress.key, workInProgress.pendingProps, workInProgress._debugOwner || null, workInProgress.mode, workInProgress.lanes);
      copiedFiber._debugStack = workInProgress._debugStack;
      copiedFiber._debugTask = workInProgress._debugTask;
      return remountFiber(current, workInProgress, copiedFiber);
    }
  }
  if (current !== null) {
    const oldProps = current.memoizedProps;
    const newProps = workInProgress.pendingProps;
    if (oldProps !== newProps || hasLegacyContextChanged() || (__DEV__ ? workInProgress.type !== current.type : false)) {
      didReceiveUpdate = true;
    } else {
      const hasScheduledUpdateOrContext = checkScheduledUpdateOrContext(current, renderLanes);
      if (!hasScheduledUpdateOrContext && (workInProgress.flags & DidCapture) === NoFlags) {
        didReceiveUpdate = false;
        return attemptEarlyBailoutIfNoScheduledUpdate(current, workInProgress, renderLanes);
      }
      if ((current.flags & ForceUpdateForLegacySuspense) !== NoFlags) {
        didReceiveUpdate = true;
      } else {
        didReceiveUpdate = false;
      }
    }
  } else {
    didReceiveUpdate = false;
    if (getIsHydrating() && isForkedChild(workInProgress)) {
      const slotIndex = workInProgress.index;
      const numberOfForks = getForksAtLevel(workInProgress);
      pushTreeId(workInProgress, numberOfForks, slotIndex);
    }
  }
  workInProgress.lanes = NoLanes;
  switch (workInProgress.tag) {
    case LazyComponent:
      {
        const elementType = workInProgress.elementType;
        return mountLazyComponent(workInProgress, elementType, renderLanes);
      }
    case FunctionComponent:
      {
        const Component = workInProgress.type;
        return updateFunctionComponent(current, workInProgress, Component, workInProgress.pendingProps, renderLanes);
      }
    case ClassComponent:
      {
        const Component = workInProgress.type;
        const unresolvedProps = workInProgress.pendingProps;
        const resolvedProps = resolveClassComponentProps(Component, unresolvedProps);
        return updateClassComponent(current, workInProgress, Component, resolvedProps, renderLanes);
      }
    case HostRoot:
      return updateHostRoot(current, workInProgress, renderLanes);
    case HostHoistable:
      if (supportsResources) {
        return updateHostHoistable(current, workInProgress, renderLanes);
      }
    case HostSingleton:
      if (supportsSingletons) {
        return updateHostSingleton(current, workInProgress, renderLanes);
      }
    case HostComponent:
      return updateHostComponent(current, workInProgress, renderLanes);
    case HostText:
      return updateHostText(current, workInProgress);
    case SuspenseComponent:
      return updateSuspenseComponent(current, workInProgress, renderLanes);
    case HostPortal:
      return updatePortalComponent(current, workInProgress, renderLanes);
    case ForwardRef:
      {
        return updateForwardRef(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
      }
    case Fragment:
      return updateFragment(current, workInProgress, renderLanes);
    case Mode:
      return updateMode(current, workInProgress, renderLanes);
    case Profiler:
      return updateProfiler(current, workInProgress, renderLanes);
    case ContextProvider:
      return updateContextProvider(current, workInProgress, renderLanes);
    case ContextConsumer:
      return updateContextConsumer(current, workInProgress, renderLanes);
    case MemoComponent:
      {
        return updateMemoComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
      }
    case SimpleMemoComponent:
      {
        return updateSimpleMemoComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
      }
    case SuspenseListComponent:
      {
        return updateSuspenseListComponent(current, workInProgress, renderLanes);
      }
    case ScopeComponent:
      {
        if (enableScopeAPI) {
          return updateScopeComponent(current, workInProgress, renderLanes);
        }
        break;
      }
    case ActivityComponent:
      {
        return updateActivityComponent(current, workInProgress, renderLanes);
      }
    case OffscreenComponent:
      {
        return updateOffscreenComponent(current, workInProgress, renderLanes, workInProgress.pendingProps);
      }
    case LegacyHiddenComponent:
      {
        if (enableLegacyHidden) {
          return updateLegacyHiddenComponent(current, workInProgress, renderLanes);
        }
        break;
      }
    case TracingMarkerComponent:
      {
        if (enableTransitionTracing) {
          return updateTracingMarkerComponent(current, workInProgress, renderLanes);
        }
        break;
      }
    case ViewTransitionComponent:
      {
        if (enableViewTransition) {
          return updateViewTransition(current, workInProgress, renderLanes);
        }
        break;
      }
    case Throw:
      {
        throw workInProgress.pendingProps;
      }
  }
  throw new Error(`Unknown unit of work tag (${workInProgress.tag}). This error is likely caused by a bug in ` + "React. Please file an issue.");
}
export { beginWork };