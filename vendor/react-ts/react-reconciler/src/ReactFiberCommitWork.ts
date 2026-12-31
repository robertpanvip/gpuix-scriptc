import type { Instance, TextInstance, ActivityInstance, SuspenseInstance, Container, HoistableRoot, FormInstance, Props, SuspendedState } from "./ReactFiberConfig";
import type { Fiber, FiberRoot } from "./ReactInternalTypes";
import type { Lanes } from "./ReactFiberLane";
import { includesLoadingIndicatorLanes, includesOnlySuspenseyCommitEligibleLanes, includesOnlyViewTransitionEligibleLanes } from "./ReactFiberLane";
import type { ActivityState } from "./ReactFiberActivityComponent";
import type { SuspenseState, RetryQueue } from "./ReactFiberSuspenseComponent";
import type { UpdateQueue } from "./ReactFiberClassUpdateQueue";
import type { FunctionComponentUpdateQueue } from "./ReactFiberHooks";
import type { Wakeable, ViewTransitionProps } from "shared/ReactTypes";
import type { OffscreenState, OffscreenInstance, OffscreenQueue } from "./ReactFiberOffscreenComponent";
import type { RootState } from "./ReactFiberRoot";
import type { Transition } from "react/src/ReactStartTransition";
import type { TracingMarkerInstance, TransitionAbort } from "./ReactFiberTracingMarkerComponent";
import type { ViewTransitionState } from "./ReactFiberViewTransitionComponent";
import { alwaysThrottleRetries, enableSuspenseThrottleConfig, enableCreateEventHandleAPI, enableProfilerTimer, enableProfilerCommitHooks, enableSuspenseCallback, enableScopeAPI, enableUpdaterTracking, enableTransitionTracing, enableLegacyHidden, enableComponentPerformanceTrack, enableViewTransition, enableDefaultTransitionIndicator } from "shared/ReactFeatureFlags";
import { FunctionComponent, ForwardRef, ClassComponent, HostRoot, HostComponent, HostHoistable, HostSingleton, HostText, HostPortal, Profiler, ActivityComponent, SuspenseComponent, DehydratedFragment, IncompleteClassComponent, MemoComponent, SimpleMemoComponent, SuspenseListComponent, ScopeComponent, OffscreenComponent, LegacyHiddenComponent, TracingMarkerComponent, ViewTransitionComponent, Fragment } from "./ReactWorkTags";
import { NoFlags, ContentReset, Placement, ChildDeletion, Snapshot, Update, Hydrate, Callback, Ref, Hydrating, Passive, BeforeMutationMask, BeforeAndAfterMutationTransitionMask, MutationMask, LayoutMask, PassiveMask, PassiveTransitionMask, Visibility, ShouldSuspendCommit, MaySuspendCommit, FormReset, Cloned, PerformedWork, ForceClientRender, DidCapture, AffectedParentLayout, ViewTransitionNamedStatic, PortalStatic } from "./ReactFiberFlags";
import { commitStartTime, pushNestedEffectDurations, popNestedEffectDurations, bubbleNestedEffectDurations, resetComponentEffectTimers, pushComponentEffectStart, popComponentEffectStart, pushComponentEffectDuration, popComponentEffectDuration, pushComponentEffectErrors, popComponentEffectErrors, pushComponentEffectDidSpawnUpdate, popComponentEffectDidSpawnUpdate, componentEffectStartTime, componentEffectEndTime, componentEffectDuration, componentEffectErrors, componentEffectSpawnedUpdate } from "./ReactProfilerTimer";
import { logComponentRender, logComponentErrored, logComponentEffect, logComponentMount, logComponentUnmount, logComponentReappeared, logComponentDisappeared, pushDeepEquality, popDeepEquality } from "./ReactFiberPerformanceTrack";
import { NoMode, ProfileMode } from "./ReactTypeOfMode";
import { deferHiddenCallbacks } from "./ReactFiberClassUpdateQueue";
import { supportsMutation, supportsPersistence, supportsHydration, supportsResources, supportsSingletons, clearSuspenseBoundary, clearSuspenseBoundaryFromContainer, createContainerChildSet, clearContainer, prepareScopeUpdate, prepareForCommit, beforeActiveInstanceBlur, detachDeletedInstance, getHoistableRoot, acquireResource, releaseResource, hydrateHoistable, createHoistableInstance, mountHoistable, unmountHoistable, prepareToCommitHoistables, maySuspendCommitInSyncRender, suspendInstance, suspendResource, resetFormInstance, registerSuspenseInstanceRetry, cancelViewTransitionName, cancelRootViewTransitionName, restoreRootViewTransitionName, isSingletonScope, updateFragmentInstanceFiber } from "./ReactFiberConfig";
import { captureCommitPhaseError, resolveRetryWakeable, attachContextPreservingListener, markCommitTimeOfFallback, markBoundaryFallback, restorePendingUpdaters, addTransitionStartCallbackToPendingTransition, addTransitionProgressCallbackToPendingTransition, addTransitionCompleteCallbackToPendingTransition, addMarkerProgressCallbackToPendingTransition, addMarkerIncompleteCallbackToPendingTransition, addMarkerCompleteCallbackToPendingTransition, retryDehydratedSuspenseBoundary, scheduleViewTransitionEvent } from "./ReactFiberWorkLoop";
import { HasEffect as HookHasEffect, Layout as HookLayout, Insertion as HookInsertion, Passive as HookPassive } from "./ReactHookEffectTags";
import { doesFiberContain } from "./ReactFiberTreeReflection";
import { isDevToolsPresent, onCommitUnmount } from "./ReactFiberDevToolsHook";
import { clearTransitionsForLanes } from "./ReactFiberLane";
import { OffscreenVisible, OffscreenPassiveEffectsConnected } from "./ReactFiberOffscreenComponent";
import { TransitionRoot, TransitionTracingMarker } from "./ReactFiberTracingMarkerComponent";
import { getViewTransitionClassName } from "./ReactFiberViewTransitionComponent";
import { commitHookLayoutEffects, commitHookLayoutUnmountEffects, commitHookEffectListMount, commitHookEffectListUnmount, commitHookPassiveMountEffects, commitHookPassiveUnmountEffects, commitClassLayoutLifecycles, commitClassDidMount, commitClassCallbacks, commitClassHiddenCallbacks, commitClassSnapshot, safelyCallComponentWillUnmount, safelyAttachRef, safelyDetachRef, commitProfilerUpdate, commitProfilerPostCommit, commitRootCallbacks } from "./ReactFiberCommitEffects";
import { commitHostMount, commitHostHydratedInstance, commitHostUpdate, commitHostTextUpdate, commitHostResetTextContent, commitShowHideSuspenseBoundary, commitShowHideHostInstance, commitShowHideHostTextInstance, commitHostPlacement, commitHostRootContainerChildren, commitHostPortalContainerChildren, commitHostHydratedContainer, commitHostHydratedActivity, commitHostHydratedSuspense, commitHostRemoveChildFromContainer, commitHostRemoveChild, commitHostSingletonAcquisition, commitHostSingletonRelease } from "./ReactFiberCommitHostEffects";
import { commitFragmentInstanceDeletionEffects, commitFragmentInstanceInsertionEffects } from "./ReactFiberFragmentInstance";
import { trackEnterViewTransitions, commitEnterViewTransitions, commitExitViewTransitions, commitBeforeUpdateViewTransition, commitNestedViewTransitions, restoreEnterOrExitViewTransitions, restoreUpdateViewTransition, restoreNestedViewTransitions, measureUpdateViewTransition, measureNestedViewTransitions, resetAppearingViewTransitions, trackAppearingViewTransition, viewTransitionCancelableChildren, pushViewTransitionCancelableScope, popViewTransitionCancelableScope } from "./ReactFiberCommitViewTransitions";
import { viewTransitionMutationContext, pushRootMutationContext, pushMutationContext, popMutationContext, rootMutationContext } from "./ReactFiberMutationTracking";
import { trackNamedViewTransition, untrackNamedViewTransition } from "./ReactFiberDuplicateViewTransitions";
import { markIndicatorHandled } from "./ReactFiberRootScheduler";
import type { Flags } from "./ReactFiberFlags";
type LayoutEffectTraversalFlags = number;
const NoLayoutEffectTraversalFlags = 0;
const IncludeWorkInProgressEffects = 1;
const IncludeHostSingletons = 2;
let offscreenSubtreeIsHidden: boolean = false;
let offscreenSubtreeWasHidden: boolean = false;
let offscreenDirectParentIsHidden: boolean = false;
let needsFormReset = false;
const PossiblyWeakSet = (typeof WeakSet === "function" ? WeakSet : Set) as new () => Set<unknown>;
let nextEffect: Fiber | null = null;
let inProgressLanes: Lanes | null = null;
let inProgressRoot: FiberRoot | null = null;
let focusedInstanceHandle: null | Fiber = null;
export let shouldFireAfterActiveInstanceBlur: boolean = false;
let viewTransitionContextChanged: boolean = false;
let inUpdateViewTransition: boolean = false;
let rootViewTransitionAffected: boolean = false;
let rootViewTransitionNameCanceled: boolean = false;
function isHydratingParent(current: Fiber, finishedWork: Fiber): boolean {
  if (finishedWork.tag === ActivityComponent) {
    const prevState: ActivityState | null = (current.memoizedState as ActivityState | null);
    const nextState: ActivityState | null = (finishedWork.memoizedState as ActivityState | null);
    return prevState !== null && nextState === null;
  } else if (finishedWork.tag === SuspenseComponent) {
    const prevState: SuspenseState | null = (current.memoizedState as SuspenseState | null);
    const nextState: SuspenseState | null = (finishedWork.memoizedState as SuspenseState | null);
    return prevState !== null && prevState.dehydrated !== null && (nextState === null || nextState.dehydrated === null);
  } else if (finishedWork.tag === HostRoot) {
    return (current.memoizedState as RootState).isDehydrated && (finishedWork.flags & ForceClientRender) === NoFlags;
  } else {
    return false;
  }
}
export function commitBeforeMutationEffects(root: FiberRoot, firstChild: Fiber, committedLanes: Lanes): void {
  focusedInstanceHandle = (prepareForCommit(root.containerInfo) as Fiber | null);
  shouldFireAfterActiveInstanceBlur = false;
  const isViewTransitionEligible = enableViewTransition && includesOnlyViewTransitionEligibleLanes(committedLanes);
  nextEffect = firstChild;
  commitBeforeMutationEffects_begin(isViewTransitionEligible);
  focusedInstanceHandle = null;
  resetAppearingViewTransitions();
}
function commitBeforeMutationEffects_begin(isViewTransitionEligible: boolean) {
  const subtreeMask = isViewTransitionEligible ? BeforeAndAfterMutationTransitionMask : BeforeMutationMask;
  while (nextEffect !== null) {
    const fiber = nextEffect;
    if (enableCreateEventHandleAPI || isViewTransitionEligible) {
      const deletions = fiber.deletions;
      if (deletions !== null) {
        const wasHidden = fiber.tag === OffscreenComponent && fiber.alternate !== null && fiber.alternate.memoizedState !== null;
        for (let i = 0; i < deletions.length; i++) {
          const deletion = deletions[i];
          commitBeforeMutationEffectsDeletion(deletion, isViewTransitionEligible && !wasHidden);
        }
      }
    }
    if (enableViewTransition && fiber.alternate === null && (fiber.flags & Placement) !== NoFlags) {
      if (isViewTransitionEligible) {
        trackEnterViewTransitions(fiber);
      }
      commitBeforeMutationEffects_complete(isViewTransitionEligible);
      continue;
    }
    if (enableViewTransition && fiber.tag === OffscreenComponent) {
      const current = fiber.alternate;
      const isHidden = fiber.memoizedState !== null;
      if (isHidden) {
        if (current !== null && current.memoizedState === null && isViewTransitionEligible) {
          commitExitViewTransitions(current);
        }
        commitBeforeMutationEffects_complete(isViewTransitionEligible);
        continue;
      } else if (current !== null && current.memoizedState !== null) {
        if (isViewTransitionEligible) {
          trackEnterViewTransitions(fiber);
        }
        commitBeforeMutationEffects_complete(isViewTransitionEligible);
        continue;
      }
    }
    const child = fiber.child;
    if ((fiber.subtreeFlags & subtreeMask) !== NoFlags && child !== null) {
      child.return = fiber;
      nextEffect = child;
    } else {
      if (isViewTransitionEligible) {
        commitNestedViewTransitions(fiber);
      }
      commitBeforeMutationEffects_complete(isViewTransitionEligible);
    }
  }
}
function commitBeforeMutationEffects_complete(isViewTransitionEligible: boolean) {
  while (nextEffect !== null) {
    const fiber = nextEffect;
    commitBeforeMutationEffectsOnFiber(fiber, isViewTransitionEligible);
    const sibling = fiber.sibling;
    if (sibling !== null) {
      sibling.return = fiber.return;
      nextEffect = sibling;
      return;
    }
    nextEffect = fiber.return;
  }
}
function commitBeforeMutationEffectsOnFiber(finishedWork: Fiber, isViewTransitionEligible: boolean) {
  const current = finishedWork.alternate;
  const flags = finishedWork.flags;
  if (enableCreateEventHandleAPI) {
    if (!shouldFireAfterActiveInstanceBlur && focusedInstanceHandle !== null) {
      if (finishedWork.tag === SuspenseComponent && isSuspenseBoundaryBeingHidden(current, finishedWork) && doesFiberContain(finishedWork, focusedInstanceHandle)) {
        shouldFireAfterActiveInstanceBlur = true;
        beforeActiveInstanceBlur(finishedWork);
      }
    }
  }
  switch (finishedWork.tag) {
    case ClassComponent:
      {
        if ((flags & Snapshot) !== NoFlags) {
          if (current !== null) {
            commitClassSnapshot(finishedWork, current);
          }
        }
        break;
      }
    case HostRoot:
      {
        if ((flags & Snapshot) !== NoFlags) {
          if (supportsMutation) {
            const root = finishedWork.stateNode;
            clearContainer(((root as Record<string | symbol, unknown>).containerInfo as PanContainer));
          }
        }
        break;
      }
    case FunctionComponent:
    case ForwardRef:
    case SimpleMemoComponent:
    case HostComponent:
    case HostHoistable:
    case HostSingleton:
    case HostText:
    case HostPortal:
    case IncompleteClassComponent:
      break;
    case ViewTransitionComponent:
      if (enableViewTransition) {
        if (isViewTransitionEligible) {
          if (current === null) {} else {
            commitBeforeUpdateViewTransition(current, finishedWork);
          }
        }
        break;
      }
    default:
      {
        if ((flags & Snapshot) !== NoFlags) {
          throw new Error("This unit of work tag should not have side-effects. This error is " + "likely caused by a bug in React. Please file an issue.");
        }
      }
  }
}
function commitBeforeMutationEffectsDeletion(deletion: Fiber, isViewTransitionEligible: boolean) {
  if (enableCreateEventHandleAPI) {
    if (doesFiberContain(deletion, focusedInstanceHandle as unknown as Fiber)) {
      shouldFireAfterActiveInstanceBlur = true;
      beforeActiveInstanceBlur(deletion);
    }
  }
  if (isViewTransitionEligible) {
    commitExitViewTransitions(deletion);
  }
}
function commitLayoutEffectOnFiber(finishedRoot: FiberRoot, current: Fiber | null, finishedWork: Fiber, committedLanes: Lanes): void {
  const prevEffectStart = pushComponentEffectStart();
  const prevEffectDuration = pushComponentEffectDuration();
  const prevEffectErrors = pushComponentEffectErrors();
  const prevEffectDidSpawnUpdate = pushComponentEffectDidSpawnUpdate();
  const flags = finishedWork.flags;
  switch (finishedWork.tag) {
    case FunctionComponent:
    case ForwardRef:
    case SimpleMemoComponent:
      {
        recursivelyTraverseLayoutEffects(finishedRoot, finishedWork, committedLanes);
        if (flags & Update) {
          commitHookLayoutEffects(finishedWork, HookLayout | HookHasEffect);
        }
        break;
      }
    case ClassComponent:
      {
        recursivelyTraverseLayoutEffects(finishedRoot, finishedWork, committedLanes);
        if (flags & Update) {
          commitClassLayoutLifecycles(finishedWork, current);
        }
        if (flags & Callback) {
          commitClassCallbacks(finishedWork);
        }
        if (flags & Ref) {
          safelyAttachRef(finishedWork, finishedWork.return);
        }
        break;
      }
    case HostRoot:
      {
        const prevProfilerEffectDuration = pushNestedEffectDurations();
        recursivelyTraverseLayoutEffects(finishedRoot, finishedWork, committedLanes);
        if (flags & Callback) {
          commitRootCallbacks(finishedWork);
        }
        if (enableProfilerTimer && enableProfilerCommitHooks) {
          finishedRoot.effectDuration += popNestedEffectDurations(prevProfilerEffectDuration);
        }
        break;
      }
    case HostSingleton:
      {
        if (supportsSingletons) {
          if (current === null && flags & Update) {
            commitHostSingletonAcquisition(finishedWork);
          }
        }
      }
    case HostHoistable:
    case HostComponent:
      {
        recursivelyTraverseLayoutEffects(finishedRoot, finishedWork, committedLanes);
        if (current === null) {
          if (flags & Update) {
            commitHostMount(finishedWork);
          } else if (flags & Hydrate) {
            commitHostHydratedInstance(finishedWork);
          }
        }
        if (flags & Ref) {
          safelyAttachRef(finishedWork, finishedWork.return);
        }
        break;
      }
    case Profiler:
      {
        if (flags & Update) {
          const prevProfilerEffectDuration = pushNestedEffectDurations();
          recursivelyTraverseLayoutEffects(finishedRoot, finishedWork, committedLanes);
          const profilerInstance = finishedWork.stateNode;
          if (enableProfilerTimer && enableProfilerCommitHooks) {
            (profilerInstance as { effectDuration: number }).effectDuration += bubbleNestedEffectDurations(prevProfilerEffectDuration);
          }
          commitProfilerUpdate(finishedWork, current, commitStartTime, ((profilerInstance as Record<string | symbol, unknown>).effectDuration as number));
        } else {
          recursivelyTraverseLayoutEffects(finishedRoot, finishedWork, committedLanes);
        }
        break;
      }
    case ActivityComponent:
      {
        recursivelyTraverseLayoutEffects(finishedRoot, finishedWork, committedLanes);
        if (flags & Update) {
          commitActivityHydrationCallbacks(finishedRoot, finishedWork);
        }
        break;
      }
    case SuspenseComponent:
      {
        recursivelyTraverseLayoutEffects(finishedRoot, finishedWork, committedLanes);
        if (flags & Update) {
          commitSuspenseHydrationCallbacks(finishedRoot, finishedWork);
        }
        if (flags & Callback) {
          const finishedState: SuspenseState | null = (finishedWork.memoizedState as SuspenseState | null);
          if (finishedState !== null) {
            const dehydrated = finishedState.dehydrated;
            if (dehydrated !== null) {
              const retry = () => retryDehydratedSuspenseBoundary(finishedWork);
              registerSuspenseInstanceRetry(dehydrated, retry);
            }
          }
        }
        break;
      }
    case OffscreenComponent:
      {
        const isHidden = finishedWork.memoizedState !== null;
        const newOffscreenSubtreeIsHidden = isHidden || offscreenSubtreeIsHidden;
        if (newOffscreenSubtreeIsHidden) {} else {
          const wasHidden = current !== null && current.memoizedState !== null;
          const newOffscreenSubtreeWasHidden = wasHidden || offscreenSubtreeWasHidden;
          const prevOffscreenSubtreeIsHidden = offscreenSubtreeIsHidden;
          const prevOffscreenSubtreeWasHidden = offscreenSubtreeWasHidden;
          offscreenSubtreeIsHidden = newOffscreenSubtreeIsHidden;
          offscreenSubtreeWasHidden = newOffscreenSubtreeWasHidden;
          if (offscreenSubtreeWasHidden && !prevOffscreenSubtreeWasHidden) {
            let layoutEffectTraversalFlags: LayoutEffectTraversalFlags;
            if (supportsSingletons) {
              layoutEffectTraversalFlags = IncludeHostSingletons;
            } else {
              layoutEffectTraversalFlags = NoLayoutEffectTraversalFlags;
            }
            if ((finishedWork.subtreeFlags & LayoutMask) !== NoFlags) {
              layoutEffectTraversalFlags |= IncludeWorkInProgressEffects;
            }
            recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
            if (enableProfilerTimer && enableProfilerCommitHooks && enableComponentPerformanceTrack && (finishedWork.mode & ProfileMode) !== NoMode && componentEffectStartTime >= 0 && componentEffectEndTime >= 0 && componentEffectEndTime - componentEffectStartTime > 0.05) {
              logComponentReappeared(finishedWork, componentEffectStartTime, componentEffectEndTime);
            }
          } else {
            recursivelyTraverseLayoutEffects(finishedRoot, finishedWork, committedLanes);
          }
          offscreenSubtreeIsHidden = prevOffscreenSubtreeIsHidden;
          offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden;
        }
        break;
      }
    case ViewTransitionComponent:
      {
        if (enableViewTransition) {
          
          recursivelyTraverseLayoutEffects(finishedRoot, finishedWork, committedLanes);
          if (flags & Ref) {
            safelyAttachRef(finishedWork, finishedWork.return);
          }
          break;
        }
        break;
      }
    case Fragment:
      if (flags & Ref) {
        safelyAttachRef(finishedWork, finishedWork.return);
      }
    default:
      {
        recursivelyTraverseLayoutEffects(finishedRoot, finishedWork, committedLanes);
        break;
      }
  }
  if (enableProfilerTimer && enableProfilerCommitHooks && enableComponentPerformanceTrack && (finishedWork.mode & ProfileMode) !== NoMode && componentEffectStartTime >= 0 && componentEffectEndTime >= 0) {
    if (componentEffectSpawnedUpdate || componentEffectDuration > 0.05) {
      logComponentEffect(finishedWork, componentEffectStartTime, componentEffectEndTime, componentEffectDuration, componentEffectErrors);
    }
    if (finishedWork.alternate === null && finishedWork.return !== null && finishedWork.return.alternate !== null && componentEffectEndTime - componentEffectStartTime > 0.05) {
      const isHydration = isHydratingParent(finishedWork.return.alternate, finishedWork.return);
      if (!isHydration) {
        logComponentMount(finishedWork, componentEffectStartTime, componentEffectEndTime);
      }
    }
  }
  popComponentEffectStart(prevEffectStart);
  popComponentEffectDuration(prevEffectDuration);
  popComponentEffectErrors(prevEffectErrors);
  popComponentEffectDidSpawnUpdate(prevEffectDidSpawnUpdate);
}
function abortRootTransitions(root: FiberRoot, abort: TransitionAbort, deletedTransitions: Set<Transition>, deletedOffscreenInstance: OffscreenInstance | null, isInDeletedTree: boolean) {
  if (enableTransitionTracing) {
    const rootTransitions = root.incompleteTransitions;
    deletedTransitions.forEach(transition => {
      if (rootTransitions.has(transition)) {
        const transitionInstance: TracingMarkerInstance = rootTransitions.get(transition) as TracingMarkerInstance;
        if (transitionInstance.aborts === null) {
          transitionInstance.aborts = [];
        }
        transitionInstance.aborts.push(abort);
        if (deletedOffscreenInstance !== null) {
          if (transitionInstance.pendingBoundaries !== null && transitionInstance.pendingBoundaries.has(deletedOffscreenInstance)) {
            transitionInstance.pendingBoundaries.delete(deletedOffscreenInstance);
          }
        }
      }
    });
  }
}
function abortTracingMarkerTransitions(abortedFiber: Fiber, abort: TransitionAbort, deletedTransitions: Set<Transition>, deletedOffscreenInstance: OffscreenInstance | null, isInDeletedTree: boolean) {
  if (enableTransitionTracing) {
    const markerInstance: TracingMarkerInstance = (abortedFiber.stateNode as TracingMarkerInstance);
    const markerTransitions = markerInstance.transitions;
    const pendingBoundaries = markerInstance.pendingBoundaries;
    if (markerTransitions !== null) {
      deletedTransitions.forEach(transition => {
        if (abortedFiber !== null && markerTransitions.has(transition) && (markerInstance.aborts === null || !markerInstance.aborts.includes(abort))) {
          if (markerInstance.transitions !== null) {
            if (markerInstance.aborts === null) {
              markerInstance.aborts = [abort];
              addMarkerIncompleteCallbackToPendingTransition((abortedFiber.memoizedProps as { name: string }).name, markerInstance.transitions, markerInstance.aborts);
            } else {
              markerInstance.aborts.push(abort);
            }
            if (deletedOffscreenInstance !== null && !isInDeletedTree && pendingBoundaries !== null && pendingBoundaries.has(deletedOffscreenInstance)) {
              pendingBoundaries.delete(deletedOffscreenInstance);
              addMarkerProgressCallbackToPendingTransition((abortedFiber.memoizedProps as { name: string }).name, deletedTransitions, pendingBoundaries);
            }
          }
        }
      });
    }
  }
}
function abortParentMarkerTransitionsForDeletedFiber(abortedFiber: Fiber, abort: TransitionAbort, deletedTransitions: Set<Transition>, deletedOffscreenInstance: OffscreenInstance | null, isInDeletedTree: boolean) {
  if (enableTransitionTracing) {
    let fiber: null | Fiber = abortedFiber;
    while (fiber !== null) {
      switch (fiber.tag) {
        case TracingMarkerComponent:
          abortTracingMarkerTransitions(fiber, abort, deletedTransitions, deletedOffscreenInstance, isInDeletedTree);
          break;
        case HostRoot:
          const root = fiber.stateNode;
          abortRootTransitions((root as FiberRoot), abort, deletedTransitions, deletedOffscreenInstance, isInDeletedTree);
          break;
        default:
          break;
      }
      fiber = fiber.return;
    }
  }
}
function commitTransitionProgress(offscreenFiber: Fiber) {
  if (enableTransitionTracing) {
    const offscreenInstance: OffscreenInstance = (offscreenFiber.stateNode as OffscreenInstance);
    let prevState: SuspenseState | null = null;
    const previousFiber = offscreenFiber.alternate;
    if (previousFiber !== null && previousFiber.memoizedState !== null) {
      prevState = (previousFiber.memoizedState as SuspenseState | null);
    }
    const nextState: SuspenseState | null = (offscreenFiber.memoizedState as SuspenseState | null);
    const wasHidden = prevState !== null;
    const isHidden = nextState !== null;
    const pendingMarkers = offscreenInstance._pendingMarkers;
    let name: unknown = null;
    const parent = offscreenFiber.return;
    if (parent !== null && parent.tag === SuspenseComponent && (parent.memoizedProps as { name: string }).name) {
      name = (parent.memoizedProps as { name: string }).name;
    }
    if (!wasHidden && isHidden) {
      if (pendingMarkers !== null) {
        pendingMarkers.forEach(markerInstance => {
          const pendingBoundaries = markerInstance.pendingBoundaries;
          const transitions = markerInstance.transitions;
          const markerName = markerInstance.name;
          if (pendingBoundaries !== null && !pendingBoundaries.has(offscreenInstance)) {
            pendingBoundaries.set(offscreenInstance, {
              name: name as string
            });
            if (transitions !== null) {
              if (markerInstance.tag === TransitionTracingMarker && markerName !== null) {
                addMarkerProgressCallbackToPendingTransition(markerName, transitions, pendingBoundaries);
              } else if (markerInstance.tag === TransitionRoot) {
                transitions.forEach(transition => {
                  addTransitionProgressCallbackToPendingTransition(transition, pendingBoundaries);
                });
              }
            }
          }
        });
      }
    } else if (wasHidden && !isHidden) {
      if (pendingMarkers !== null) {
        pendingMarkers.forEach(markerInstance => {
          const pendingBoundaries = markerInstance.pendingBoundaries;
          const transitions = markerInstance.transitions;
          const markerName = markerInstance.name;
          if (pendingBoundaries !== null && pendingBoundaries.has(offscreenInstance)) {
            pendingBoundaries.delete(offscreenInstance);
            if (transitions !== null) {
              if (markerInstance.tag === TransitionTracingMarker && markerName !== null) {
                addMarkerProgressCallbackToPendingTransition(markerName, transitions, pendingBoundaries);
                if (pendingBoundaries.size === 0) {
                  if (markerInstance.aborts === null) {
                    addMarkerCompleteCallbackToPendingTransition(markerName, transitions);
                  }
                  markerInstance.transitions = null;
                  markerInstance.pendingBoundaries = null;
                  markerInstance.aborts = null;
                }
              } else if (markerInstance.tag === TransitionRoot) {
                transitions.forEach(transition => {
                  addTransitionProgressCallbackToPendingTransition(transition, pendingBoundaries);
                });
              }
            }
          }
        });
      }
    }
  }
}
function hideOrUnhideAllChildren(parentFiber: Fiber, isHidden: boolean) {
  if (!supportsMutation) {
    return;
  }
  let child = parentFiber.child;
  while (child !== null) {
    hideOrUnhideAllChildrenOnFiber(child, isHidden);
    child = child.sibling;
  }
}
function hideOrUnhideAllChildrenOnFiber(fiber: Fiber, isHidden: boolean) {
  if (!supportsMutation) {
    return;
  }
  switch (fiber.tag) {
    case HostComponent:
    case HostHoistable:
      {
        commitShowHideHostInstance(fiber, isHidden);
        hideOrUnhideNearestPortals(fiber, isHidden);
        return;
      }
    case HostText:
      {
        commitShowHideHostTextInstance(fiber, isHidden);
        return;
      }
    case DehydratedFragment:
      {
        commitShowHideSuspenseBoundary(fiber, isHidden);
        return;
      }
    case OffscreenComponent:
    case LegacyHiddenComponent:
      {
        const offscreenState: OffscreenState | null = (fiber.memoizedState as OffscreenState | null);
        if (offscreenState !== null) {} else {
          hideOrUnhideAllChildren(fiber, isHidden);
        }
        return;
      }
    case ViewTransitionComponent:
      {
        if (enableViewTransition) {
          const prevMutationContext = pushMutationContext();
          const prevUpdate = inUpdateViewTransition;
          const props = fiber.memoizedProps;
          inUpdateViewTransition = getViewTransitionClassName((((props as Record<string | symbol, unknown>).default as ViewTransitionClass | null | undefined) as import("/workspace/pan/vendor/react-ts/shared/ReactTypes").ViewTransitionClass | null | undefined), (((props as Record<string | symbol, unknown>).update as ViewTransitionClass | null | undefined) as import("/workspace/pan/vendor/react-ts/shared/ReactTypes").ViewTransitionClass | null | undefined)) !== "none";
          hideOrUnhideAllChildren(fiber, isHidden);
          inUpdateViewTransition = prevUpdate;
          popMutationContext(prevMutationContext);
          return;
        }
        hideOrUnhideAllChildren(fiber, isHidden);
        return;
      }
    case HostPortal:
      {
        const prevMutationContext = pushMutationContext();
        hideOrUnhideAllChildren(fiber, isHidden);
        if (viewTransitionMutationContext && inUpdateViewTransition) {
          rootViewTransitionAffected = true;
        }
        popMutationContext(prevMutationContext);
        return;
      }
    default:
      {
        hideOrUnhideAllChildren(fiber, isHidden);
        return;
      }
  }
}
function hideOrUnhideNearestPortals(parentFiber: Fiber, isHidden: boolean) {
  if (!supportsMutation) {
    return;
  }
  if (parentFiber.subtreeFlags & PortalStatic) {
    let child = parentFiber.child;
    while (child !== null) {
      hideOrUnhideNearestPortalsOnFiber(child, isHidden);
      child = child.sibling;
    }
  }
}
function hideOrUnhideNearestPortalsOnFiber(fiber: Fiber, isHidden: boolean) {
  if (!supportsMutation) {
    return;
  }
  switch (fiber.tag) {
    case HostPortal:
      {
        hideOrUnhideAllChildrenOnFiber(fiber, isHidden);
        return;
      }
    case OffscreenComponent:
      {
        const offscreenState: OffscreenState | null = (fiber.memoizedState as OffscreenState | null);
        if (offscreenState !== null) {} else {
          hideOrUnhideNearestPortals(fiber, isHidden);
        }
        return;
      }
    case ViewTransitionComponent:
      {
        if (enableViewTransition) {
          const prevUpdate = inUpdateViewTransition;
          const props = fiber.memoizedProps;
          inUpdateViewTransition = getViewTransitionClassName((((props as Record<string | symbol, unknown>).default as ViewTransitionClass | null | undefined) as import("/workspace/pan/vendor/react-ts/shared/ReactTypes").ViewTransitionClass | null | undefined), (((props as Record<string | symbol, unknown>).update as ViewTransitionClass | null | undefined) as import("/workspace/pan/vendor/react-ts/shared/ReactTypes").ViewTransitionClass | null | undefined)) !== "none";
          hideOrUnhideNearestPortals(fiber, isHidden);
          inUpdateViewTransition = prevUpdate;
          return;
        }
        hideOrUnhideNearestPortals(fiber, isHidden);
        return;
      }
    default:
      {
        hideOrUnhideNearestPortals(fiber, isHidden);
        return;
      }
  }
}
function detachFiberMutation(fiber: Fiber) {
  const alternate = fiber.alternate;
  if (alternate !== null) {
    alternate.return = null;
  }
  fiber.return = null;
}
function detachFiberAfterEffects(fiber: Fiber) {
  const alternate = fiber.alternate;
  if (alternate !== null) {
    fiber.alternate = null;
    detachFiberAfterEffects(alternate);
  }
  fiber.child = null;
  fiber.deletions = null;
  fiber.sibling = null;
  if (fiber.tag === HostComponent) {
    const hostInstance: Instance | null = (fiber.stateNode as HostNode | null);
    if (hostInstance !== null) {
      detachDeletedInstance(hostInstance);
    }
  }
  fiber.stateNode = null;
  
  fiber.return = null;
  fiber.dependencies = null;
  fiber.memoizedProps = null;
  fiber.memoizedState = null;
  fiber.pendingProps = null;
  fiber.stateNode = null;
  fiber.updateQueue = null;
}
let hostParent: Instance | Container | null = null;
let hostParentIsContainer: boolean = false;
function commitDeletionEffects(root: FiberRoot, returnFiber: Fiber, deletedFiber: Fiber) {
  const prevEffectStart = pushComponentEffectStart();
  if (supportsMutation) {
    let parent: null | Fiber = returnFiber;
    findParent: while (parent !== null) {
      switch (parent.tag) {
        case HostSingleton:
          {
            if (supportsSingletons) {
              if (isSingletonScope(parent.type)) {
                hostParent = (parent.stateNode as HostNode | PanContainer | null);
                hostParentIsContainer = false;
                break findParent;
              }
              break;
            }
          }
        case HostComponent:
          {
            hostParent = (parent.stateNode as HostNode | PanContainer | null);
            hostParentIsContainer = false;
            break findParent;
          }
        case HostRoot:
        case HostPortal:
          {
            hostParent = (parent.stateNode as { containerInfo: Container }).containerInfo;
            hostParentIsContainer = true;
            break findParent;
          }
      }
      parent = parent.return;
    }
    if (hostParent === null) {
      throw new Error("Expected to find a host parent. This error is likely caused by " + "a bug in React. Please file an issue.");
    }
    commitDeletionEffectsOnFiber(root, returnFiber, deletedFiber);
    hostParent = null;
    hostParentIsContainer = false;
  } else {
    commitDeletionEffectsOnFiber(root, returnFiber, deletedFiber);
  }
  if (enableProfilerTimer && enableProfilerCommitHooks && enableComponentPerformanceTrack && (deletedFiber.mode & ProfileMode) !== NoMode && componentEffectStartTime >= 0 && componentEffectEndTime >= 0 && componentEffectEndTime - componentEffectStartTime > 0.05) {
    logComponentUnmount(deletedFiber, componentEffectStartTime, componentEffectEndTime);
  }
  popComponentEffectStart(prevEffectStart);
  detachFiberMutation(deletedFiber);
}
function recursivelyTraverseDeletionEffects(finishedRoot: FiberRoot, nearestMountedAncestor: Fiber, parent: Fiber) {
  let child = parent.child;
  while (child !== null) {
    commitDeletionEffectsOnFiber(finishedRoot, nearestMountedAncestor, child);
    child = child.sibling;
  }
}
function commitDeletionEffectsOnFiber(finishedRoot: FiberRoot, nearestMountedAncestor: Fiber, deletedFiber: Fiber) {
  onCommitUnmount(deletedFiber);
  const prevEffectStart = pushComponentEffectStart();
  const prevEffectDuration = pushComponentEffectDuration();
  const prevEffectErrors = pushComponentEffectErrors();
  const prevEffectDidSpawnUpdate = pushComponentEffectDidSpawnUpdate();
  switch (deletedFiber.tag) {
    case HostHoistable:
      {
        if (supportsResources) {
          if (!offscreenSubtreeWasHidden) {
            safelyDetachRef(deletedFiber, nearestMountedAncestor);
          }
          recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
          if (deletedFiber.memoizedState) {
            releaseResource(deletedFiber.memoizedState);
          } else if (deletedFiber.stateNode) {
            if (!offscreenSubtreeWasHidden) {
              unmountHoistable(deletedFiber.stateNode);
            }
          }
          break;
        }
      }
    case HostSingleton:
      {
        if (supportsSingletons) {
          if (!offscreenSubtreeWasHidden) {
            safelyDetachRef(deletedFiber, nearestMountedAncestor);
          }
          commitFragmentInstanceDeletionEffects(deletedFiber);
          const prevHostParent = hostParent;
          const prevHostParentIsContainer = hostParentIsContainer;
          if (isSingletonScope(deletedFiber.type)) {
            hostParent = (deletedFiber.stateNode as HostNode | PanContainer | null);
            hostParentIsContainer = false;
          }
          recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
          commitHostSingletonRelease(deletedFiber);
          hostParent = prevHostParent;
          hostParentIsContainer = prevHostParentIsContainer;
          break;
        }
      }
    case HostComponent:
      {
        if (!offscreenSubtreeWasHidden) {
          safelyDetachRef(deletedFiber, nearestMountedAncestor);
        }
        commitFragmentInstanceDeletionEffects(deletedFiber);
      }
    case HostText:
      {
        if (deletedFiber.tag === HostText) {
          commitFragmentInstanceDeletionEffects(deletedFiber);
        }
        if (supportsMutation) {
          const prevHostParent = hostParent;
          const prevHostParentIsContainer = hostParentIsContainer;
          hostParent = null;
          recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
          hostParent = prevHostParent;
          hostParentIsContainer = prevHostParentIsContainer;
          if (hostParent !== null) {
            if (hostParentIsContainer) {
              commitHostRemoveChildFromContainer(deletedFiber, nearestMountedAncestor, hostParent as unknown as Container, deletedFiber.stateNode as Instance | TextInstance);
            } else {
              commitHostRemoveChild(deletedFiber, nearestMountedAncestor, hostParent as unknown as Instance, deletedFiber.stateNode as Instance | TextInstance);
            }
          }
        } else {
          recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
        }
        break;
      }
    case DehydratedFragment:
      {
        if (enableSuspenseCallback) {
          const hydrationCallbacks = finishedRoot.hydrationCallbacks;
          if (hydrationCallbacks !== null) {
            try {
              const onDeleted = hydrationCallbacks.onDeleted;
              if (onDeleted) {
                onDeleted(deletedFiber.stateNode as SuspenseInstance | ActivityInstance);
              }
            } catch (error) {
              captureCommitPhaseError(deletedFiber, nearestMountedAncestor, error);
            }
          }
        }
        if (supportsMutation) {
          if (hostParent !== null) {
            if (hostParentIsContainer) {
              clearSuspenseBoundaryFromContainer(hostParent as unknown as Container, deletedFiber.stateNode as SuspenseInstance);
            } else {
              clearSuspenseBoundary(hostParent as unknown as Instance, deletedFiber.stateNode as SuspenseInstance);
            }
          }
        }
        break;
      }
    case HostPortal:
      {
        if (supportsMutation) {
          const prevHostParent = hostParent;
          const prevHostParentIsContainer = hostParentIsContainer;
          hostParent = (deletedFiber.stateNode as { containerInfo: Container }).containerInfo;
          hostParentIsContainer = true;
          recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
          hostParent = prevHostParent;
          hostParentIsContainer = prevHostParentIsContainer;
        } else {
          if (supportsPersistence) {
            commitHostPortalContainerChildren((deletedFiber.stateNode as { containerInfo: PanContainer; pendingChildren: ChildSet; }), deletedFiber, createContainerChildSet() as ChildSet);
          }
          recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
        }
        break;
      }
    case FunctionComponent:
    case ForwardRef:
    case MemoComponent:
    case SimpleMemoComponent:
      {
        commitHookEffectListUnmount(HookInsertion, deletedFiber, nearestMountedAncestor);
        if (!offscreenSubtreeWasHidden) {
          commitHookLayoutUnmountEffects(deletedFiber, nearestMountedAncestor, HookLayout);
        }
        recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
        break;
      }
    case ClassComponent:
      {
        if (!offscreenSubtreeWasHidden) {
          safelyDetachRef(deletedFiber, nearestMountedAncestor);
          const instance = deletedFiber.stateNode;
          if (typeof (instance as Record<string | symbol, unknown>).componentWillUnmount === "function") {
            safelyCallComponentWillUnmount(deletedFiber, nearestMountedAncestor, instance);
          }
        }
        recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
        break;
      }
    case ScopeComponent:
      {
        if (enableScopeAPI) {
          if (!offscreenSubtreeWasHidden) {
            safelyDetachRef(deletedFiber, nearestMountedAncestor);
          }
        }
        recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
        break;
      }
    case OffscreenComponent:
      {
        const prevOffscreenSubtreeWasHidden = offscreenSubtreeWasHidden;
        offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden || deletedFiber.memoizedState !== null;
        recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
        offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden;
        break;
      }
    case ViewTransitionComponent:
      {
        if (enableViewTransition) {
          
          safelyDetachRef(deletedFiber, nearestMountedAncestor);
          recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
          break;
        }
      }
    case Fragment:
      {
        if (!offscreenSubtreeWasHidden) {
          safelyDetachRef(deletedFiber, nearestMountedAncestor);
        }
        recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
        break;
      }
    default:
      {
        recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
        break;
      }
  }
  if (enableProfilerTimer && enableProfilerCommitHooks && enableComponentPerformanceTrack && (deletedFiber.mode & ProfileMode) !== NoMode && componentEffectStartTime >= 0 && componentEffectEndTime >= 0 && (componentEffectSpawnedUpdate || componentEffectDuration > 0.05)) {
    logComponentEffect(deletedFiber, componentEffectStartTime, componentEffectEndTime, componentEffectDuration, componentEffectErrors);
  }
  popComponentEffectStart(prevEffectStart);
  popComponentEffectDuration(prevEffectDuration);
  popComponentEffectErrors(prevEffectErrors);
  popComponentEffectDidSpawnUpdate(prevEffectDidSpawnUpdate);
}
function commitSuspenseCallback(finishedWork: Fiber) {
  const newState: SuspenseState | null = (finishedWork.memoizedState as SuspenseState | null);
  if (enableSuspenseCallback && newState !== null) {
    const suspenseCallback = (finishedWork.memoizedProps as { suspenseCallback: unknown }).suspenseCallback;
    if (typeof suspenseCallback === "function") {
      const retryQueue: RetryQueue | null = finishedWork.updateQueue as RetryQueue | null;
      if (retryQueue !== null) {
        suspenseCallback(new Set(retryQueue));
      }
    } else {}
  }
}
function commitActivityHydrationCallbacks(finishedRoot: FiberRoot, finishedWork: Fiber) {
  if (!supportsHydration) {
    return;
  }
  const newState: ActivityState | null = (finishedWork.memoizedState as ActivityState | null);
  if (newState === null) {
    const current = finishedWork.alternate;
    if (current !== null) {
      const prevState: ActivityState | null = (current.memoizedState as ActivityState | null);
      if (prevState !== null) {
        const activityInstance = prevState.dehydrated;
        commitHostHydratedActivity(activityInstance, finishedWork);
        if (enableSuspenseCallback) {
          try {
            const hydrationCallbacks = finishedRoot.hydrationCallbacks;
            if (hydrationCallbacks !== null) {
              const onHydrated = hydrationCallbacks.onHydrated;
              if (onHydrated) {
                onHydrated(activityInstance);
              }
            }
          } catch (error) {
            captureCommitPhaseError(finishedWork, finishedWork.return, error);
          }
        }
      }
    }
  }
}
function commitSuspenseHydrationCallbacks(finishedRoot: FiberRoot, finishedWork: Fiber) {
  if (!supportsHydration) {
    return;
  }
  const newState: SuspenseState | null = (finishedWork.memoizedState as SuspenseState | null);
  if (newState === null) {
    const current = finishedWork.alternate;
    if (current !== null) {
      const prevState: SuspenseState | null = (current.memoizedState as SuspenseState | null);
      if (prevState !== null) {
        const suspenseInstance = prevState.dehydrated;
        if (suspenseInstance !== null) {
          commitHostHydratedSuspense(suspenseInstance, finishedWork);
          if (enableSuspenseCallback) {
            try {
              const hydrationCallbacks = finishedRoot.hydrationCallbacks;
              if (hydrationCallbacks !== null) {
                const onHydrated = hydrationCallbacks.onHydrated;
                if (onHydrated) {
                  onHydrated(suspenseInstance);
                }
              }
            } catch (error) {
              captureCommitPhaseError(finishedWork, finishedWork.return, error);
            }
          }
        }
      }
    }
  }
}
function getRetryCache(finishedWork: Fiber) {
  switch (finishedWork.tag) {
    case ActivityComponent:
    case SuspenseComponent:
    case SuspenseListComponent:
      {
        let retryCache = finishedWork.stateNode;
        if (retryCache === null) {
          retryCache = finishedWork.stateNode = new PossiblyWeakSet();
        }
        return retryCache;
      }
    case OffscreenComponent:
      {
        const instance: OffscreenInstance = (finishedWork.stateNode as OffscreenInstance);
        let retryCache: null | Set<Wakeable> | WeakSet<Wakeable> = instance._retryCache;
        if (retryCache === null) {
          retryCache = instance._retryCache = new PossiblyWeakSet();
        }
        return retryCache;
      }
    default:
      {
        throw new Error(`Unexpected Suspense handler tag (${finishedWork.tag}). This is a ` + "bug in React.");
      }
  }
}
function attachSuspenseRetryListeners(finishedWork: Fiber, wakeables: RetryQueue) {
  const retryCache = getRetryCache(finishedWork);
  wakeables.forEach(wakeable => {
    if (!(retryCache as { has: (value: unknown) => boolean }).has(wakeable)) {
      (retryCache as { add: (...args: Array<unknown>) => unknown }).add(wakeable);
      if (enableUpdaterTracking) {
        if (isDevToolsPresent) {
          if (inProgressLanes !== null && inProgressRoot !== null) {
            restorePendingUpdaters(inProgressRoot, inProgressLanes);
          } else {
            throw Error("Expected finished root and lanes to be set. This is a bug in React.");
          }
        }
      }
      const retry = () => resolveRetryWakeable(finishedWork, wakeable);
      attachContextPreservingListener(wakeable, retry);
    }
  });
}
function isSuspenseBoundaryBeingHidden(current: Fiber | null, finishedWork: Fiber): boolean {
  if (current !== null) {
    const oldState: SuspenseState | null = (current.memoizedState as SuspenseState | null);
    if (oldState === null || oldState.dehydrated !== null) {
      const newState: SuspenseState | null = (finishedWork.memoizedState as SuspenseState | null);
      return newState !== null && newState.dehydrated === null;
    }
  }
  return false;
}
export function commitMutationEffects(root: FiberRoot, finishedWork: Fiber, committedLanes: Lanes) {
  inProgressLanes = committedLanes;
  inProgressRoot = root;
  rootViewTransitionAffected = false;
  inUpdateViewTransition = false;
  resetComponentEffectTimers();
  commitMutationEffectsOnFiber(finishedWork, root, committedLanes);
  inProgressLanes = null;
  inProgressRoot = null;
}
function recursivelyTraverseMutationEffects(root: FiberRoot, parentFiber: Fiber, lanes: Lanes) {
  const deletions = parentFiber.deletions;
  if (deletions !== null) {
    for (let i = 0; i < deletions.length; i++) {
      const childToDelete = deletions[i];
      commitDeletionEffects(root, parentFiber, childToDelete);
    }
  }
  if (parentFiber.subtreeFlags & (MutationMask | Cloned)) {
    let child = parentFiber.child;
    while (child !== null) {
      commitMutationEffectsOnFiber(child, root, lanes);
      child = child.sibling;
    }
  }
}
let currentHoistableRoot: HoistableRoot | null = null;
function commitMutationEffectsOnFiber(finishedWork: Fiber, root: FiberRoot, lanes: Lanes) {
  const prevEffectStart = pushComponentEffectStart();
  const prevEffectDuration = pushComponentEffectDuration();
  const prevEffectErrors = pushComponentEffectErrors();
  const prevEffectDidSpawnUpdate = pushComponentEffectDidSpawnUpdate();
  const current = finishedWork.alternate;
  const flags = finishedWork.flags;
  switch (finishedWork.tag) {
    case FunctionComponent:
    case ForwardRef:
    case MemoComponent:
    case SimpleMemoComponent:
      {
        if (flags & Update) {
          const updateQueue: FunctionComponentUpdateQueue | null = finishedWork.updateQueue as FunctionComponentUpdateQueue | null;
          const eventPayloads = updateQueue !== null ? updateQueue.events : null;
          if (eventPayloads !== null) {
            for (let ii = 0; ii < eventPayloads.length; ii++) {
              const {
                ref,
                nextImpl
              } = eventPayloads[ii];
              ref.impl = nextImpl;
            }
          }
        }
        recursivelyTraverseMutationEffects(root, finishedWork, lanes);
        commitReconciliationEffects(finishedWork, lanes);
        if (flags & Update) {
          commitHookEffectListUnmount(HookInsertion | HookHasEffect, finishedWork, finishedWork.return);
          commitHookEffectListMount(HookInsertion | HookHasEffect, finishedWork);
          commitHookLayoutUnmountEffects(finishedWork, finishedWork.return, HookLayout | HookHasEffect);
        }
        break;
      }
    case ClassComponent:
      {
        recursivelyTraverseMutationEffects(root, finishedWork, lanes);
        commitReconciliationEffects(finishedWork, lanes);
        if (flags & Ref) {
          if (!offscreenSubtreeWasHidden && current !== null) {
            safelyDetachRef(current, current.return);
          }
        }
        if (flags & Callback && offscreenSubtreeIsHidden) {
          const updateQueue: UpdateQueue<unknown> | null = finishedWork.updateQueue as UpdateQueue<unknown> | null;
          if (updateQueue !== null) {
            deferHiddenCallbacks(updateQueue);
          }
        }
        break;
      }
    case HostHoistable:
      {
        if (supportsResources) {
          const hoistableRoot: HoistableRoot = currentHoistableRoot as PanContainer;
          recursivelyTraverseMutationEffects(root, finishedWork, lanes);
          commitReconciliationEffects(finishedWork, lanes);
          if (flags & Ref) {
            if (!offscreenSubtreeWasHidden && current !== null) {
              safelyDetachRef(current, current.return);
            }
          }
          if (flags & Update) {
            const currentResource = current !== null ? current.memoizedState : null;
            const newResource = finishedWork.memoizedState;
            if (current === null) {
              if (newResource === null) {
                if (finishedWork.stateNode === null) {
                  if (offscreenSubtreeIsHidden) {
                    finishedWork.stateNode = createHoistableInstance(finishedWork.type, finishedWork.memoizedProps, root.containerInfo, finishedWork);
                  } else {
                    finishedWork.stateNode = hydrateHoistable(hoistableRoot, finishedWork.type, finishedWork.memoizedProps, finishedWork);
                  }
                } else if (!offscreenSubtreeIsHidden) {
                  mountHoistable(hoistableRoot, finishedWork.type, finishedWork.stateNode);
                }
              } else {
                finishedWork.stateNode = acquireResource(hoistableRoot, newResource, finishedWork.memoizedProps);
              }
            } else if (currentResource !== newResource) {
              if (currentResource === null) {
                const instance = current.stateNode;
                if (instance !== null && !offscreenSubtreeWasHidden) {
                  unmountHoistable(instance);
                }
              } else {
                releaseResource(currentResource);
              }
              if (newResource === null) {
                if (!offscreenSubtreeIsHidden) {
                  mountHoistable(hoistableRoot, finishedWork.type, finishedWork.stateNode);
                }
              } else {
                acquireResource(hoistableRoot, newResource, finishedWork.memoizedProps);
              }
            } else if (newResource === null && finishedWork.stateNode !== null) {
              commitHostUpdate(finishedWork, finishedWork.memoizedProps, current.memoizedProps);
            }
          }
          break;
        }
      }
    case HostSingleton:
      {
        if (supportsSingletons) {
          recursivelyTraverseMutationEffects(root, finishedWork, lanes);
          commitReconciliationEffects(finishedWork, lanes);
          if (flags & Ref) {
            if (!offscreenSubtreeWasHidden && current !== null) {
              safelyDetachRef(current, current.return);
            }
          }
          if (current !== null && flags & Update) {
            const newProps = finishedWork.memoizedProps;
            const oldProps = current.memoizedProps;
            commitHostUpdate(finishedWork, newProps, oldProps);
          }
          break;
        }
      }
    case HostComponent:
      {
        const prevOffscreenDirectParentIsHidden = offscreenDirectParentIsHidden;
        offscreenDirectParentIsHidden = false;
        recursivelyTraverseMutationEffects(root, finishedWork, lanes);
        offscreenDirectParentIsHidden = prevOffscreenDirectParentIsHidden;
        commitReconciliationEffects(finishedWork, lanes);
        if (flags & Ref) {
          if (!offscreenSubtreeWasHidden && current !== null) {
            safelyDetachRef(current, current.return);
          }
        }
        if (supportsMutation) {
          if (finishedWork.flags & ContentReset) {
            commitHostResetTextContent(finishedWork);
          }
          if (flags & Update) {
            const instance: Instance = (finishedWork.stateNode as HostNode);
            if (instance != null) {
              const newProps = finishedWork.memoizedProps;
              const oldProps = current !== null ? current.memoizedProps : newProps;
              commitHostUpdate(finishedWork, newProps, oldProps);
            }
          }
          if (flags & FormReset) {
            needsFormReset = true;
            
          }
        } else {
          if (supportsPersistence) {
            if (finishedWork.alternate !== null) {
              finishedWork.alternate.stateNode = finishedWork.stateNode;
            }
          }
        }
        break;
      }
    case HostText:
      {
        recursivelyTraverseMutationEffects(root, finishedWork, lanes);
        commitReconciliationEffects(finishedWork, lanes);
        if (flags & Update) {
          if (supportsMutation) {
            if (finishedWork.stateNode === null) {
              throw new Error("This should have a text node initialized. This error is likely " + "caused by a bug in React. Please file an issue.");
            }
            const newText: string = (finishedWork.memoizedProps as string);
            const oldText: string = ((current !== null ? current.memoizedProps : newText as string) as string);
            commitHostTextUpdate(finishedWork, newText, oldText);
          }
        }
        break;
      }
    case HostRoot:
      {
        const prevProfilerEffectDuration = pushNestedEffectDurations();
        pushRootMutationContext();
        if (supportsResources) {
          prepareToCommitHoistables();
          const previousHoistableRoot = currentHoistableRoot;
          currentHoistableRoot = (getHoistableRoot(root.containerInfo) as PanContainer | null);
          recursivelyTraverseMutationEffects(root, finishedWork, lanes);
          currentHoistableRoot = previousHoistableRoot;
          commitReconciliationEffects(finishedWork, lanes);
        } else {
          recursivelyTraverseMutationEffects(root, finishedWork, lanes);
          commitReconciliationEffects(finishedWork, lanes);
        }
        if (flags & Update) {
          if (supportsMutation && supportsHydration) {
            if (current !== null) {
              const prevRootState: RootState = (current.memoizedState as RootState);
              if (prevRootState.isDehydrated) {
                commitHostHydratedContainer(root, finishedWork);
              }
            }
          }
          if (supportsPersistence) {
            commitHostRootContainerChildren(root, finishedWork);
          }
        }
        if (needsFormReset) {
          needsFormReset = false;
          recursivelyResetForms(finishedWork);
        }
        if (enableProfilerTimer && enableProfilerCommitHooks) {
          root.effectDuration += popNestedEffectDurations(prevProfilerEffectDuration);
        }
        popMutationContext(false);
        if (enableDefaultTransitionIndicator && rootMutationContext && includesLoadingIndicatorLanes(lanes)) {
          markIndicatorHandled(root);
        }
        break;
      }
    case HostPortal:
      {
        const prevOffscreenDirectParentIsHidden = offscreenDirectParentIsHidden;
        offscreenDirectParentIsHidden = offscreenSubtreeIsHidden;
        const prevMutationContext = pushMutationContext();
        if (supportsResources) {
          const previousHoistableRoot = currentHoistableRoot;
          currentHoistableRoot = (getHoistableRoot((finishedWork.stateNode as { containerInfo: Container }).containerInfo) as PanContainer | null);
          recursivelyTraverseMutationEffects(root, finishedWork, lanes);
          commitReconciliationEffects(finishedWork, lanes);
          currentHoistableRoot = previousHoistableRoot;
        } else {
          recursivelyTraverseMutationEffects(root, finishedWork, lanes);
          commitReconciliationEffects(finishedWork, lanes);
        }
        if (viewTransitionMutationContext && inUpdateViewTransition) {
          rootViewTransitionAffected = true;
        }
        popMutationContext(prevMutationContext);
        offscreenDirectParentIsHidden = prevOffscreenDirectParentIsHidden;
        if (flags & Update) {
          if (supportsPersistence) {
            commitHostPortalContainerChildren((finishedWork.stateNode as { containerInfo: PanContainer; pendingChildren: ChildSet; }), finishedWork, (finishedWork.stateNode as { pendingChildren: ChildSet }).pendingChildren);
          }
        }
        break;
      }
    case Profiler:
      {
        const prevProfilerEffectDuration = pushNestedEffectDurations();
        recursivelyTraverseMutationEffects(root, finishedWork, lanes);
        commitReconciliationEffects(finishedWork, lanes);
        if (enableProfilerTimer && enableProfilerCommitHooks) {
          const profilerInstance = finishedWork.stateNode;
          (profilerInstance as { effectDuration: number }).effectDuration += bubbleNestedEffectDurations(prevProfilerEffectDuration);
        }
        break;
      }
    case ActivityComponent:
      {
        recursivelyTraverseMutationEffects(root, finishedWork, lanes);
        commitReconciliationEffects(finishedWork, lanes);
        if (flags & Update) {
          const retryQueue: RetryQueue | null = finishedWork.updateQueue as RetryQueue | null;
          if (retryQueue !== null) {
            finishedWork.updateQueue = null;
            attachSuspenseRetryListeners(finishedWork, retryQueue);
          }
        }
        break;
      }
    case SuspenseComponent:
      {
        recursivelyTraverseMutationEffects(root, finishedWork, lanes);
        commitReconciliationEffects(finishedWork, lanes);
        const offscreenFiber: Fiber = finishedWork.child as Fiber;
        if (offscreenFiber.flags & Visibility) {
          const isShowingFallback = finishedWork.memoizedState as SuspenseState | null !== null;
          const wasShowingFallback = current !== null && current.memoizedState as SuspenseState | null !== null;
          if (enableSuspenseThrottleConfig && isShowingFallback && !wasShowingFallback) {
            markBoundaryFallback((offscreenFiber.stateNode as OffscreenInstance));
          }
          if (alwaysThrottleRetries) {
            if (isShowingFallback !== wasShowingFallback) {
              markCommitTimeOfFallback();
            }
          } else {
            if (isShowingFallback && !wasShowingFallback) {
              markCommitTimeOfFallback();
            }
          }
        }
        if (flags & Update) {
          try {
            commitSuspenseCallback(finishedWork);
          } catch (error) {
            captureCommitPhaseError(finishedWork, finishedWork.return, error);
          }
          const retryQueue: RetryQueue | null = finishedWork.updateQueue as RetryQueue | null;
          if (retryQueue !== null) {
            finishedWork.updateQueue = null;
            attachSuspenseRetryListeners(finishedWork, retryQueue);
          }
        }
        break;
      }
    case OffscreenComponent:
      {
        const newState: OffscreenState | null = (finishedWork.memoizedState as OffscreenState | null);
        const isHidden = newState !== null;
        const wasHidden = current !== null && current.memoizedState !== null;
        const prevOffscreenSubtreeIsHidden = offscreenSubtreeIsHidden;
        const prevOffscreenSubtreeWasHidden = offscreenSubtreeWasHidden;
        const prevOffscreenDirectParentIsHidden = offscreenDirectParentIsHidden;
        offscreenSubtreeIsHidden = prevOffscreenSubtreeIsHidden || isHidden;
        offscreenDirectParentIsHidden = prevOffscreenDirectParentIsHidden || isHidden;
        offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden || wasHidden;
        recursivelyTraverseMutationEffects(root, finishedWork, lanes);
        offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden;
        offscreenDirectParentIsHidden = prevOffscreenDirectParentIsHidden;
        offscreenSubtreeIsHidden = prevOffscreenSubtreeIsHidden;
        if (wasHidden && !isHidden && !prevOffscreenSubtreeIsHidden && !prevOffscreenSubtreeWasHidden && enableProfilerTimer && enableProfilerCommitHooks && enableComponentPerformanceTrack && (finishedWork.mode & ProfileMode) !== NoMode && componentEffectStartTime >= 0 && componentEffectEndTime >= 0 && componentEffectEndTime - componentEffectStartTime > 0.05) {
          logComponentReappeared(finishedWork, componentEffectStartTime, componentEffectEndTime);
        }
        commitReconciliationEffects(finishedWork, lanes);
        if (flags & Visibility) {
          const offscreenInstance: OffscreenInstance = (finishedWork.stateNode as OffscreenInstance);
          if (isHidden) {
            offscreenInstance._visibility &= ~OffscreenVisible;
          } else {
            offscreenInstance._visibility |= OffscreenVisible;
          }
          const isUpdate = current !== null;
          if (isHidden) {
            if (isUpdate && !wasHidden && !offscreenSubtreeIsHidden && !offscreenSubtreeWasHidden) {
              let layoutEffectTraversalFlags: LayoutEffectTraversalFlags;
              if (supportsSingletons) {
                layoutEffectTraversalFlags = IncludeHostSingletons;
              } else {
                layoutEffectTraversalFlags = NoLayoutEffectTraversalFlags;
              }
              const newOffscreenSubtreeIsHidden = isHidden || offscreenSubtreeIsHidden;
              const newOffscreenSubtreeWasHidden = wasHidden || offscreenSubtreeWasHidden;
              const prevSubtreeIsHidden = offscreenSubtreeIsHidden;
              const prevSubtreeWasHidden = offscreenSubtreeWasHidden;
              offscreenSubtreeIsHidden = newOffscreenSubtreeIsHidden;
              offscreenSubtreeWasHidden = newOffscreenSubtreeWasHidden;
              recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
              if (enableProfilerTimer && enableProfilerCommitHooks && enableComponentPerformanceTrack && (finishedWork.mode & ProfileMode) !== NoMode && componentEffectStartTime >= 0 && componentEffectEndTime >= 0 && componentEffectEndTime - componentEffectStartTime > 0.05) {
                logComponentDisappeared(finishedWork, componentEffectStartTime, componentEffectEndTime);
              }
              offscreenSubtreeIsHidden = prevSubtreeIsHidden;
              offscreenSubtreeWasHidden = prevSubtreeWasHidden;
            }
          }
          if (supportsMutation) {
            if (isHidden || !offscreenDirectParentIsHidden) {
              hideOrUnhideAllChildren(finishedWork, isHidden);
            }
          }
        }
        if (flags & Update) {
          const offscreenQueue: OffscreenQueue | null = finishedWork.updateQueue as OffscreenQueue | null;
          if (offscreenQueue !== null) {
            const retryQueue = offscreenQueue.retryQueue;
            if (retryQueue !== null) {
              offscreenQueue.retryQueue = null;
              attachSuspenseRetryListeners(finishedWork, retryQueue);
            }
          }
        }
        break;
      }
    case SuspenseListComponent:
      {
        recursivelyTraverseMutationEffects(root, finishedWork, lanes);
        commitReconciliationEffects(finishedWork, lanes);
        if (flags & Update) {
          const retryQueue: Set<Wakeable> | null = finishedWork.updateQueue as Set<Wakeable> | null;
          if (retryQueue !== null) {
            finishedWork.updateQueue = null;
            attachSuspenseRetryListeners(finishedWork, retryQueue);
          }
        }
        break;
      }
    case ViewTransitionComponent:
      {
        if (enableViewTransition) {
          if (flags & Ref) {
            if (!offscreenSubtreeWasHidden && current !== null) {
              safelyDetachRef(current, current.return);
            }
          }
          const prevMutationContext = pushMutationContext();
          const prevUpdate = inUpdateViewTransition;
          const isViewTransitionEligible = enableViewTransition && includesOnlyViewTransitionEligibleLanes(lanes);
          const props = finishedWork.memoizedProps;
          inUpdateViewTransition = isViewTransitionEligible && getViewTransitionClassName((((props as Record<string | symbol, unknown>).default as ViewTransitionClass | null | undefined) as import("/workspace/pan/vendor/react-ts/shared/ReactTypes").ViewTransitionClass | null | undefined), (((props as Record<string | symbol, unknown>).update as ViewTransitionClass | null | undefined) as import("/workspace/pan/vendor/react-ts/shared/ReactTypes").ViewTransitionClass | null | undefined)) !== "none";
          recursivelyTraverseMutationEffects(root, finishedWork, lanes);
          commitReconciliationEffects(finishedWork, lanes);
          if (isViewTransitionEligible) {
            if (current === null) {} else if (viewTransitionMutationContext) {
              finishedWork.flags |= Update;
            }
          }
          inUpdateViewTransition = prevUpdate;
          popMutationContext(prevMutationContext);
          break;
        }
        break;
      }
    case ScopeComponent:
      {
        if (enableScopeAPI) {
          recursivelyTraverseMutationEffects(root, finishedWork, lanes);
          commitReconciliationEffects(finishedWork, lanes);
          if (flags & Ref) {
            if (!offscreenSubtreeWasHidden && current !== null) {
              safelyDetachRef(finishedWork, finishedWork.return);
            }
            if (!offscreenSubtreeIsHidden) {
              safelyAttachRef(finishedWork, finishedWork.return);
            }
          }
          if (flags & Update) {
            const scopeInstance = finishedWork.stateNode;
            prepareScopeUpdate(scopeInstance, finishedWork);
          }
        }
        break;
      }
    case Fragment:
      if (flags & Ref) {
        if (!offscreenSubtreeWasHidden && current !== null) {
          safelyDetachRef(current, current.return);
        }
      }
      if (current && current.stateNode !== null) {
        updateFragmentInstanceFiber(finishedWork, current.stateNode);
      }
    default:
      {
        recursivelyTraverseMutationEffects(root, finishedWork, lanes);
        commitReconciliationEffects(finishedWork, lanes);
        break;
      }
  }
  if (enableProfilerTimer && enableProfilerCommitHooks && enableComponentPerformanceTrack && (finishedWork.mode & ProfileMode) !== NoMode && componentEffectStartTime >= 0 && componentEffectEndTime >= 0) {
    if (componentEffectSpawnedUpdate || componentEffectDuration > 0.05) {
      logComponentEffect(finishedWork, componentEffectStartTime, componentEffectEndTime, componentEffectDuration, componentEffectErrors);
    }
    if (finishedWork.alternate === null && finishedWork.return !== null && finishedWork.return.alternate !== null && componentEffectEndTime - componentEffectStartTime > 0.05) {
      const isHydration = isHydratingParent(finishedWork.return.alternate, finishedWork.return);
      if (!isHydration) {
        logComponentMount(finishedWork, componentEffectStartTime, componentEffectEndTime);
      }
    }
  }
  popComponentEffectStart(prevEffectStart);
  popComponentEffectDuration(prevEffectDuration);
  popComponentEffectErrors(prevEffectErrors);
  popComponentEffectDidSpawnUpdate(prevEffectDidSpawnUpdate);
}
function commitReconciliationEffects(finishedWork: Fiber, committedLanes: Lanes) {
  const flags = finishedWork.flags;
  if (flags & Placement) {
    commitHostPlacement(finishedWork);
    finishedWork.flags &= ~Placement;
  }
  if (flags & Hydrating) {
    finishedWork.flags &= ~Hydrating;
  }
}
function recursivelyResetForms(parentFiber: Fiber) {
  if (parentFiber.subtreeFlags & FormReset) {
    let child = parentFiber.child;
    while (child !== null) {
      resetFormOnFiber(child);
      child = child.sibling;
    }
  }
}
function resetFormOnFiber(fiber: Fiber) {
  recursivelyResetForms(fiber);
  if (fiber.tag === HostComponent && fiber.flags & FormReset) {
    const formInstance: FormInstance = (fiber.stateNode as HostNode);
    resetFormInstance(formInstance);
  }
}
export function commitAfterMutationEffects(root: FiberRoot, finishedWork: Fiber, committedLanes: Lanes): void {
  if (!enableViewTransition) {
    return;
  }
  commitAfterMutationEffectsOnFiber(finishedWork, root, committedLanes);
}
function recursivelyTraverseAfterMutationEffects(root: FiberRoot, parentFiber: Fiber, lanes: Lanes) {
  if (parentFiber.subtreeFlags & BeforeAndAfterMutationTransitionMask) {
    let child = parentFiber.child;
    while (child !== null) {
      commitAfterMutationEffectsOnFiber(child, root, lanes);
      child = child.sibling;
    }
  } else {
    measureNestedViewTransitions(parentFiber, false);
  }
}
function commitAfterMutationEffectsOnFiber(finishedWork: Fiber, root: FiberRoot, lanes: Lanes) {
  const current = finishedWork.alternate;
  if (current === null) {
    commitEnterViewTransitions(finishedWork, false);
    return;
  }
  switch (finishedWork.tag) {
    case HostRoot:
      {
        viewTransitionContextChanged = false;
        rootViewTransitionNameCanceled = false;
        pushViewTransitionCancelableScope();
        recursivelyTraverseAfterMutationEffects(root, finishedWork, lanes);
        if (!viewTransitionContextChanged && !rootViewTransitionAffected) {
          const cancelableChildren = viewTransitionCancelableChildren;
          if (cancelableChildren !== null) {
            for (let i = 0; i < cancelableChildren.length; i += 3) {
              cancelViewTransitionName(cancelableChildren[i] as unknown as Instance, cancelableChildren[i + 1] as unknown as string, cancelableChildren[i + 2] as unknown as Props);
            }
          }
          cancelRootViewTransitionName(root.containerInfo);
          rootViewTransitionNameCanceled = true;
        }
        popViewTransitionCancelableScope(null);
        break;
      }
    case HostComponent:
      {
        recursivelyTraverseAfterMutationEffects(root, finishedWork, lanes);
        break;
      }
    case HostPortal:
      {
        const prevContextChanged = viewTransitionContextChanged;
        viewTransitionContextChanged = false;
        recursivelyTraverseAfterMutationEffects(root, finishedWork, lanes);
        if (viewTransitionContextChanged) {
          rootViewTransitionAffected = true;
        }
        viewTransitionContextChanged = prevContextChanged;
        break;
      }
    case OffscreenComponent:
      {
        const isHidden = finishedWork.memoizedState !== null;
        if (isHidden) {} else {
          const wasHidden = current.memoizedState !== null;
          if (wasHidden) {
            commitEnterViewTransitions(finishedWork, false);
          } else {
            recursivelyTraverseAfterMutationEffects(root, finishedWork, lanes);
          }
        }
        break;
      }
    case ViewTransitionComponent:
      {
        const prevContextChanged = viewTransitionContextChanged;
        const prevCancelableChildren = pushViewTransitionCancelableScope();
        viewTransitionContextChanged = false;
        recursivelyTraverseAfterMutationEffects(root, finishedWork, lanes);
        if (viewTransitionContextChanged) {
          finishedWork.flags |= Update;
        }
        const inViewport = measureUpdateViewTransition(current, finishedWork, false);
        if ((finishedWork.flags & Update) === NoFlags || !inViewport) {
          if (prevCancelableChildren === null) {} else {
            prevCancelableChildren.push.apply(prevCancelableChildren, (viewTransitionCancelableChildren as (string | HostNode | Props)[]));
            popViewTransitionCancelableScope(prevCancelableChildren);
          }
        } else {
          const props: ViewTransitionProps = (finishedWork.memoizedProps as ViewTransitionProps);
          scheduleViewTransitionEvent(finishedWork, (props.onUpdate as ((instance: HostNode, timeline: unknown, options: unknown, types: string[]) => void | (() => void)) | null | undefined));
          popViewTransitionCancelableScope(prevCancelableChildren);
        }
        if ((finishedWork.flags & AffectedParentLayout) !== NoFlags) {
          viewTransitionContextChanged = true;
        } else {
          viewTransitionContextChanged = prevContextChanged;
        }
        break;
      }
    default:
      {
        recursivelyTraverseAfterMutationEffects(root, finishedWork, lanes);
        break;
      }
  }
}
export function commitLayoutEffects(finishedWork: Fiber, root: FiberRoot, committedLanes: Lanes): void {
  inProgressLanes = committedLanes;
  inProgressRoot = root;
  resetComponentEffectTimers();
  const current = finishedWork.alternate;
  commitLayoutEffectOnFiber(root, current, finishedWork, committedLanes);
  inProgressLanes = null;
  inProgressRoot = null;
}
function recursivelyTraverseLayoutEffects(root: FiberRoot, parentFiber: Fiber, lanes: Lanes) {
  if (parentFiber.subtreeFlags & LayoutMask) {
    let child = parentFiber.child;
    while (child !== null) {
      const current = child.alternate;
      commitLayoutEffectOnFiber(root, current, child, lanes);
      child = child.sibling;
    }
  }
}
export function disappearLayoutEffectsForDEVValidation(finishedWork: Fiber) {
  
}
function disappearLayoutEffects(finishedWork: Fiber, layoutEffectTraversalFlags: LayoutEffectTraversalFlags) {
  const prevEffectStart = pushComponentEffectStart();
  const prevEffectDuration = pushComponentEffectDuration();
  const prevEffectErrors = pushComponentEffectErrors();
  const prevEffectDidSpawnUpdate = pushComponentEffectDidSpawnUpdate();
  switch (finishedWork.tag) {
    case FunctionComponent:
    case ForwardRef:
    case MemoComponent:
    case SimpleMemoComponent:
      {
        commitHookLayoutUnmountEffects(finishedWork, finishedWork.return, HookLayout);
        recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
        break;
      }
    case ClassComponent:
      {
        safelyDetachRef(finishedWork, finishedWork.return);
        const instance = finishedWork.stateNode;
        if (typeof (instance as Record<string | symbol, unknown>).componentWillUnmount === "function") {
          safelyCallComponentWillUnmount(finishedWork, finishedWork.return, instance);
        }
        recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
        break;
      }
    case HostSingleton:
      {
        if (supportsSingletons) {
          const includeHostSingletons = (layoutEffectTraversalFlags & IncludeHostSingletons) !== NoLayoutEffectTraversalFlags;
          if (includeHostSingletons) {
            commitHostSingletonRelease(finishedWork);
          }
        }
      }
    case HostComponent:
      {
        safelyDetachRef(finishedWork, finishedWork.return);
        if (finishedWork.tag === HostComponent || finishedWork.tag === HostSingleton) {
          commitFragmentInstanceDeletionEffects(finishedWork);
        }
        recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
        break;
      }
    case HostText:
      {
        commitFragmentInstanceDeletionEffects(finishedWork);
        break;
      }
    case HostHoistable:
      {
        safelyDetachRef(finishedWork, finishedWork.return);
        if (supportsResources) {
          const instance = finishedWork.stateNode;
          if (finishedWork.memoizedState === null && instance !== null && !offscreenSubtreeWasHidden) {
            unmountHoistable(instance);
          }
        }
        recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
        break;
      }
    case OffscreenComponent:
      {
        const isHidden = finishedWork.memoizedState !== null;
        if (isHidden) {} else {
          recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
        }
        break;
      }
    case ViewTransitionComponent:
      {
        if (enableViewTransition) {
          
          safelyDetachRef(finishedWork, finishedWork.return);
        }
        recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
        break;
      }
    case Fragment:
      {
        safelyDetachRef(finishedWork, finishedWork.return);
      }
    default:
      {
        recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
        break;
      }
  }
  if (enableProfilerTimer && enableProfilerCommitHooks && enableComponentPerformanceTrack && (finishedWork.mode & ProfileMode) !== NoMode && componentEffectStartTime >= 0 && componentEffectEndTime >= 0 && (componentEffectSpawnedUpdate || componentEffectDuration > 0.05)) {
    logComponentEffect(finishedWork, componentEffectStartTime, componentEffectEndTime, componentEffectDuration, componentEffectErrors);
  }
  popComponentEffectStart(prevEffectStart);
  popComponentEffectDuration(prevEffectDuration);
  popComponentEffectErrors(prevEffectErrors);
  popComponentEffectDidSpawnUpdate(prevEffectDidSpawnUpdate);
}
function recursivelyTraverseDisappearLayoutEffects(parentFiber: Fiber, layoutEffectTraversalFlags: LayoutEffectTraversalFlags) {
  let child = parentFiber.child;
  while (child !== null) {
    disappearLayoutEffects(child, layoutEffectTraversalFlags);
    child = child.sibling;
  }
}
export function reappearLayoutEffectsForDEVValidation(finishedRoot: FiberRoot, current: Fiber | null, finishedWork: Fiber) {
  
}
function reappearLayoutEffects(finishedRoot: FiberRoot, current: Fiber | null, finishedWork: Fiber, layoutEffectTraversalFlags: LayoutEffectTraversalFlags) {
  const prevEffectStart = pushComponentEffectStart();
  const prevEffectDuration = pushComponentEffectDuration();
  const prevEffectErrors = pushComponentEffectErrors();
  const prevEffectDidSpawnUpdate = pushComponentEffectDidSpawnUpdate();
  const flags = finishedWork.flags;
  const includeWorkInProgressEffects = (layoutEffectTraversalFlags & IncludeWorkInProgressEffects) !== NoLayoutEffectTraversalFlags;
  switch (finishedWork.tag) {
    case FunctionComponent:
    case ForwardRef:
    case SimpleMemoComponent:
      {
        recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
        commitHookLayoutEffects(finishedWork, HookLayout);
        break;
      }
    case ClassComponent:
      {
        recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
        commitClassDidMount(finishedWork);
        commitClassHiddenCallbacks(finishedWork);
        if (includeWorkInProgressEffects && flags & Callback) {
          commitClassCallbacks(finishedWork);
        }
        safelyAttachRef(finishedWork, finishedWork.return);
        break;
      }
    case HostSingleton:
      {
        if (supportsSingletons) {
          const includeHostSingletons = (layoutEffectTraversalFlags & IncludeHostSingletons) !== NoLayoutEffectTraversalFlags;
          if (includeHostSingletons) {
            commitHostSingletonAcquisition(finishedWork);
          }
        }
      }
    case HostComponent:
      {
        if (finishedWork.tag === HostComponent || finishedWork.tag === HostSingleton) {
          commitFragmentInstanceInsertionEffects(finishedWork);
        }
        recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
        if (includeWorkInProgressEffects && current === null && flags & Update) {
          commitHostMount(finishedWork);
        }
        safelyAttachRef(finishedWork, finishedWork.return);
        break;
      }
    case HostText:
      {
        commitFragmentInstanceInsertionEffects(finishedWork);
        break;
      }
    case HostHoistable:
      {
        if (supportsResources) {
          const instance = finishedWork.stateNode;
          if (finishedWork.memoizedState === null && instance !== null && !offscreenSubtreeIsHidden) {
            mountHoistable(getHoistableRoot((instance! as Record<string | symbol, unknown>).ownerDocument), finishedWork.type, instance);
          }
        }
        recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
        if (includeWorkInProgressEffects && current === null && flags & Update) {
          commitHostMount(finishedWork);
        }
        safelyAttachRef(finishedWork, finishedWork.return);
        break;
      }
    case Profiler:
      {
        if (includeWorkInProgressEffects && flags & Update) {
          const prevProfilerEffectDuration = pushNestedEffectDurations();
          recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
          const profilerInstance = finishedWork.stateNode;
          if (enableProfilerTimer && enableProfilerCommitHooks) {
            (profilerInstance as { effectDuration: number }).effectDuration += bubbleNestedEffectDurations(prevProfilerEffectDuration);
          }
          commitProfilerUpdate(finishedWork, current, commitStartTime, ((profilerInstance as Record<string | symbol, unknown>).effectDuration as number));
        } else {
          recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
        }
        break;
      }
    case ActivityComponent:
      {
        recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
        if (includeWorkInProgressEffects && flags & Update) {
          commitActivityHydrationCallbacks(finishedRoot, finishedWork);
        }
        break;
      }
    case SuspenseComponent:
      {
        recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
        if (includeWorkInProgressEffects && flags & Update) {
          commitSuspenseHydrationCallbacks(finishedRoot, finishedWork);
        }
        break;
      }
    case OffscreenComponent:
      {
        const offscreenState: OffscreenState = (finishedWork.memoizedState as OffscreenState);
        const isHidden = offscreenState !== null;
        if (isHidden) {} else {
          recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
        }
        safelyAttachRef(finishedWork, finishedWork.return);
        break;
      }
    case ViewTransitionComponent:
      {
        if (enableViewTransition) {
          recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
          
          safelyAttachRef(finishedWork, finishedWork.return);
          break;
        }
        break;
      }
    case Fragment:
      {
        safelyAttachRef(finishedWork, finishedWork.return);
      }
    default:
      {
        recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
        break;
      }
  }
  if (enableProfilerTimer && enableProfilerCommitHooks && enableComponentPerformanceTrack && (finishedWork.mode & ProfileMode) !== NoMode && componentEffectStartTime >= 0 && componentEffectEndTime >= 0 && (componentEffectSpawnedUpdate || componentEffectDuration > 0.05)) {
    logComponentEffect(finishedWork, componentEffectStartTime, componentEffectEndTime, componentEffectDuration, componentEffectErrors);
  }
  popComponentEffectStart(prevEffectStart);
  popComponentEffectDuration(prevEffectDuration);
  popComponentEffectErrors(prevEffectErrors);
  popComponentEffectDidSpawnUpdate(prevEffectDidSpawnUpdate);
}
function recursivelyTraverseReappearLayoutEffects(finishedRoot: FiberRoot, parentFiber: Fiber, layoutEffectTraversalFlags: LayoutEffectTraversalFlags) {
  const childLayoutEffectTraversalFlags = (parentFiber.subtreeFlags & LayoutMask) !== NoFlags ? layoutEffectTraversalFlags : layoutEffectTraversalFlags & ~IncludeWorkInProgressEffects;
  let child = parentFiber.child;
  while (child !== null) {
    const current = child.alternate;
    reappearLayoutEffects(finishedRoot, current, child, childLayoutEffectTraversalFlags);
    child = child.sibling;
  }
}
function commitOffscreenPassiveMountEffects(finishedWork: Fiber, instance: OffscreenInstance) {
  if (enableTransitionTracing) {
    const offscreenState: OffscreenState = (finishedWork.memoizedState as OffscreenState);
    const queue: OffscreenQueue | null = finishedWork.updateQueue as OffscreenQueue | null;
    const isHidden = offscreenState !== null;
    if (queue !== null) {
      if (isHidden) {
        const transitions = queue.transitions;
        if (transitions !== null) {
          transitions.forEach(transition => {
            if (instance._transitions === null) {
              instance._transitions = new Set();
            }
            instance._transitions.add(transition);
          });
        }
        const markerInstances = queue.markerInstances;
        if (markerInstances !== null) {
          markerInstances.forEach(markerInstance => {
            const markerTransitions = markerInstance.transitions;
            if (markerTransitions !== null) {
              markerTransitions.forEach(transition => {
                if (instance._transitions === null) {
                  instance._transitions = new Set();
                } else if (instance._transitions.has(transition)) {
                  if (markerInstance.pendingBoundaries === null) {
                    markerInstance.pendingBoundaries = new Map();
                  }
                  if (instance._pendingMarkers === null) {
                    instance._pendingMarkers = new Set();
                  }
                  instance._pendingMarkers.add(markerInstance);
                }
              });
            }
          });
        }
      }
      finishedWork.updateQueue = null;
    }
    commitTransitionProgress(finishedWork);
    if (!isHidden) {
      instance._transitions = null;
      instance._pendingMarkers = null;
    }
  }
}
function commitTracingMarkerPassiveMountEffect(finishedWork: Fiber) {
  const instance = finishedWork.stateNode;
  if ((instance as Record<string | symbol, unknown>).transitions !== null && (instance as Record<string | symbol, unknown>).pendingBoundaries === null) {
    addMarkerCompleteCallbackToPendingTransition((finishedWork.memoizedProps as { name: string }).name, ((instance as Record<string | symbol, unknown>).transitions as Set<Transition>));
    (instance as Record<string | symbol, unknown>).transitions = null;
    (instance as Record<string | symbol, unknown>).pendingBoundaries = null;
    (instance as Record<string | symbol, unknown>).aborts = null;
    (instance as Record<string | symbol, unknown>).name = null;
  }
}
export function commitPassiveMountEffects(root: FiberRoot, finishedWork: Fiber, committedLanes: Lanes, committedTransitions: Array<Transition> | null, renderEndTime: number): void {
  resetComponentEffectTimers();
  commitPassiveMountOnFiber(root, finishedWork, committedLanes, committedTransitions, enableProfilerTimer && enableComponentPerformanceTrack ? renderEndTime : 0);
}
function recursivelyTraversePassiveMountEffects(root: FiberRoot, parentFiber: Fiber, committedLanes: Lanes, committedTransitions: Array<Transition> | null, endTime: number) {
  const isViewTransitionEligible = enableViewTransition && includesOnlyViewTransitionEligibleLanes(committedLanes);
  const subtreeMask = isViewTransitionEligible ? PassiveTransitionMask : PassiveMask;
  if (parentFiber.subtreeFlags & subtreeMask || enableProfilerTimer && enableComponentPerformanceTrack && parentFiber.actualDuration !== 0 && (parentFiber.alternate === null || parentFiber.alternate.child !== parentFiber.child)) {
    let child = parentFiber.child;
    while (child !== null) {
      if (enableProfilerTimer && enableComponentPerformanceTrack) {
        const nextSibling = child.sibling;
        commitPassiveMountOnFiber(root, child, committedLanes, committedTransitions, nextSibling !== null ? nextSibling.actualStartTime as unknown as number : endTime);
        child = nextSibling;
      } else {
        commitPassiveMountOnFiber(root, child, committedLanes, committedTransitions, 0);
        child = child.sibling;
      }
    }
  } else if (isViewTransitionEligible) {
    restoreNestedViewTransitions(parentFiber);
  }
}
let inHydratedSubtree = false;
function commitPassiveMountOnFiber(finishedRoot: FiberRoot, finishedWork: Fiber, committedLanes: Lanes, committedTransitions: Array<Transition> | null, endTime: number): void {
  const prevEffectStart = pushComponentEffectStart();
  const prevEffectDuration = pushComponentEffectDuration();
  const prevEffectErrors = pushComponentEffectErrors();
  const prevEffectDidSpawnUpdate = pushComponentEffectDidSpawnUpdate();
  const prevDeepEquality = pushDeepEquality();
  const isViewTransitionEligible = enableViewTransition ? includesOnlyViewTransitionEligibleLanes(committedLanes) : false;
  if (isViewTransitionEligible && finishedWork.alternate === null && finishedWork.return !== null && finishedWork.return.alternate !== null) {
    restoreEnterOrExitViewTransitions(finishedWork);
  }
  const flags = finishedWork.flags;
  switch (finishedWork.tag) {
    case FunctionComponent:
    case ForwardRef:
    case SimpleMemoComponent:
      {
        if (enableProfilerTimer && enableComponentPerformanceTrack && (finishedWork.mode & ProfileMode) !== NoMode && finishedWork.actualStartTime as unknown as number > 0 && (finishedWork.flags & PerformedWork) !== NoFlags) {
          logComponentRender(finishedWork, finishedWork.actualStartTime as unknown as number, endTime, inHydratedSubtree, committedLanes);
        }
        recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, endTime);
        if (flags & Passive) {
          commitHookPassiveMountEffects(finishedWork, HookPassive | HookHasEffect);
        }
        break;
      }
    case ClassComponent:
      {
        if (enableProfilerTimer && enableComponentPerformanceTrack && (finishedWork.mode & ProfileMode) !== NoMode && finishedWork.actualStartTime as unknown as number > 0) {
          if ((finishedWork.flags & DidCapture) !== NoFlags) {
            logComponentErrored(finishedWork, finishedWork.actualStartTime as unknown as number, endTime, []);
          } else if ((finishedWork.flags & PerformedWork) !== NoFlags) {
            logComponentRender(finishedWork, finishedWork.actualStartTime as unknown as number, endTime, inHydratedSubtree, committedLanes);
          }
        }
        recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, endTime);
        break;
      }
    case HostRoot:
      {
        const prevProfilerEffectDuration = pushNestedEffectDurations();
        const wasInHydratedSubtree = inHydratedSubtree;
        if (enableProfilerTimer && enableComponentPerformanceTrack) {
          inHydratedSubtree = finishedWork.alternate !== null && (finishedWork.alternate.memoizedState as RootState).isDehydrated && (finishedWork.flags & ForceClientRender) === NoFlags;
        }
        recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, endTime);
        if (enableProfilerTimer && enableComponentPerformanceTrack) {
          inHydratedSubtree = wasInHydratedSubtree;
        }
        if (isViewTransitionEligible) {
          if (supportsMutation && rootViewTransitionNameCanceled) {
            restoreRootViewTransitionName(finishedRoot.containerInfo);
          }
        }
        if (flags & Passive) {
          if (enableTransitionTracing) {
            const root: FiberRoot = (finishedWork.stateNode as FiberRoot);
            const incompleteTransitions = root.incompleteTransitions;
            if (committedTransitions !== null) {
              committedTransitions.forEach(transition => {
                addTransitionStartCallbackToPendingTransition(transition);
              });
              clearTransitionsForLanes(finishedRoot, committedLanes);
            }
            incompleteTransitions.forEach((markerInstance, transition) => {
              const pendingBoundaries = markerInstance.pendingBoundaries;
              if (pendingBoundaries === null || pendingBoundaries.size === 0) {
                if (markerInstance.aborts === null) {
                  addTransitionCompleteCallbackToPendingTransition(transition);
                }
                incompleteTransitions.delete(transition);
              }
            });
            clearTransitionsForLanes(finishedRoot, committedLanes);
          }
        }
        if (enableProfilerTimer && enableProfilerCommitHooks) {
          finishedRoot.passiveEffectDuration += popNestedEffectDurations(prevProfilerEffectDuration);
        }
        break;
      }
    case Profiler:
      {
        if (flags & Passive) {
          const prevProfilerEffectDuration = pushNestedEffectDurations();
          recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, endTime);
          const profilerInstance = finishedWork.stateNode;
          if (enableProfilerTimer && enableProfilerCommitHooks) {
            (profilerInstance as { passiveEffectDuration: number }).passiveEffectDuration += bubbleNestedEffectDurations(prevProfilerEffectDuration);
          }
          commitProfilerPostCommit(finishedWork, finishedWork.alternate, commitStartTime, ((profilerInstance as Record<string | symbol, unknown>).passiveEffectDuration as number));
        } else {
          recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, endTime);
        }
        break;
      }
    case ActivityComponent:
      {
        const wasInHydratedSubtree = inHydratedSubtree;
        if (enableProfilerTimer && enableComponentPerformanceTrack) {
          const prevState: ActivityState | null = ((finishedWork.alternate !== null ? finishedWork.alternate.memoizedState : null as ActivityState | null) as ActivityState | null);
          const nextState: ActivityState | null = (finishedWork.memoizedState as ActivityState | null);
          if (prevState !== null && nextState === null) {
            const deletions = finishedWork.deletions;
            if (deletions !== null && deletions.length > 0 && deletions[0].tag === DehydratedFragment) {
              inHydratedSubtree = false;
              const hydrationErrors = prevState.hydrationErrors;
              if (hydrationErrors !== null) {
                const startTime: number = finishedWork.actualStartTime as number;
                logComponentErrored(finishedWork, startTime, endTime, hydrationErrors);
              }
            } else {
              inHydratedSubtree = true;
            }
          } else {
            inHydratedSubtree = false;
          }
        }
        recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, endTime);
        if (enableProfilerTimer && enableComponentPerformanceTrack) {
          inHydratedSubtree = wasInHydratedSubtree;
        }
        break;
      }
    case SuspenseComponent:
      {
        const wasInHydratedSubtree = inHydratedSubtree;
        if (enableProfilerTimer && enableComponentPerformanceTrack) {
          const prevState: SuspenseState | null = ((finishedWork.alternate !== null ? finishedWork.alternate.memoizedState : null as SuspenseState | null) as SuspenseState | null);
          const nextState: SuspenseState | null = (finishedWork.memoizedState as SuspenseState | null);
          if (prevState !== null && prevState.dehydrated !== null && (nextState === null || nextState.dehydrated === null)) {
            const deletions = finishedWork.deletions;
            if (deletions !== null && deletions.length > 0 && deletions[0].tag === DehydratedFragment) {
              inHydratedSubtree = false;
              const hydrationErrors = prevState.hydrationErrors;
              if (hydrationErrors !== null) {
                const startTime: number = finishedWork.actualStartTime as number;
                logComponentErrored(finishedWork, startTime, endTime, hydrationErrors);
              }
            } else {
              inHydratedSubtree = true;
            }
          } else {
            inHydratedSubtree = false;
          }
        }
        recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, endTime);
        if (enableProfilerTimer && enableComponentPerformanceTrack) {
          inHydratedSubtree = wasInHydratedSubtree;
        }
        break;
      }
    case LegacyHiddenComponent:
      {
        if (enableLegacyHidden) {
          recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, endTime);
          if (flags & Passive) {
            const instance: OffscreenInstance = (finishedWork.stateNode as OffscreenInstance);
            commitOffscreenPassiveMountEffects(finishedWork, instance);
          }
        }
        break;
      }
    case OffscreenComponent:
      {
        const instance: OffscreenInstance = (finishedWork.stateNode as OffscreenInstance);
        const current = finishedWork.alternate;
        const nextState: OffscreenState | null = (finishedWork.memoizedState as OffscreenState | null);
        const isHidden = nextState !== null;
        if (isHidden) {
          if (isViewTransitionEligible && current !== null && current.memoizedState === null) {
            restoreEnterOrExitViewTransitions(current);
          }
          if (instance._visibility & OffscreenPassiveEffectsConnected) {
            recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, endTime);
          } else {
            recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, endTime);
          }
        } else {
          if (isViewTransitionEligible && current !== null && current.memoizedState !== null) {
            restoreEnterOrExitViewTransitions(finishedWork);
          }
          if (instance._visibility & OffscreenPassiveEffectsConnected) {
            recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, endTime);
          } else {
            instance._visibility |= OffscreenPassiveEffectsConnected;
            const includeWorkInProgressEffects = (finishedWork.subtreeFlags & PassiveMask) !== NoFlags || enableProfilerTimer && enableComponentPerformanceTrack && finishedWork.actualDuration !== 0 && (finishedWork.alternate === null || finishedWork.alternate.child !== finishedWork.child);
            recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects, endTime);
            if (enableProfilerTimer && enableProfilerCommitHooks && enableComponentPerformanceTrack && (finishedWork.mode & ProfileMode) !== NoMode && !inHydratedSubtree) {
              const startTime = finishedWork.actualStartTime as unknown as number;
              if (startTime >= 0 && endTime - startTime > 0.05) {
                logComponentReappeared(finishedWork, startTime, endTime);
              }
              if (componentEffectStartTime >= 0 && componentEffectEndTime >= 0 && componentEffectEndTime - componentEffectStartTime > 0.05) {
                logComponentReappeared(finishedWork, componentEffectStartTime, componentEffectEndTime);
              }
            }
          }
        }
        if (flags & Passive) {
          commitOffscreenPassiveMountEffects(finishedWork, instance);
        }
        break;
      }
    case ViewTransitionComponent:
      {
        if (enableViewTransition) {
          if (isViewTransitionEligible) {
            const current = finishedWork.alternate;
            if (current === null) {} else {
              restoreUpdateViewTransition(current, finishedWork);
            }
          }
          recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, endTime);
          break;
        }
      }
    case TracingMarkerComponent:
      {
        if (enableTransitionTracing) {
          recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, endTime);
          if (flags & Passive) {
            commitTracingMarkerPassiveMountEffect(finishedWork);
          }
          break;
        }
      }
    default:
      {
        recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, endTime);
        break;
      }
  }
  if (enableProfilerTimer && enableProfilerCommitHooks && enableComponentPerformanceTrack && (finishedWork.mode & ProfileMode) !== NoMode) {
    const isMount = !inHydratedSubtree && finishedWork.alternate === null && finishedWork.return !== null && finishedWork.return.alternate !== null;
    if (isMount) {
      const startTime = finishedWork.actualStartTime as unknown as number;
      if (startTime >= 0 && endTime - startTime > 0.05) {
        logComponentMount(finishedWork, startTime, endTime);
      }
    }
    if (componentEffectStartTime >= 0 && componentEffectEndTime >= 0) {
      if (componentEffectSpawnedUpdate || componentEffectDuration > 0.05) {
        logComponentEffect(finishedWork, componentEffectStartTime, componentEffectEndTime, componentEffectDuration, componentEffectErrors);
      }
      if (isMount && componentEffectEndTime - componentEffectStartTime > 0.05) {
        logComponentMount(finishedWork, componentEffectStartTime, componentEffectEndTime);
      }
    }
  }
  popComponentEffectStart(prevEffectStart);
  popComponentEffectDuration(prevEffectDuration);
  popComponentEffectErrors(prevEffectErrors);
  popComponentEffectDidSpawnUpdate(prevEffectDidSpawnUpdate);
  popDeepEquality(prevDeepEquality);
}
function recursivelyTraverseReconnectPassiveEffects(finishedRoot: FiberRoot, parentFiber: Fiber, committedLanes: Lanes, committedTransitions: Array<Transition> | null, includeWorkInProgressEffects: boolean, endTime: number) {
  const childShouldIncludeWorkInProgressEffects = includeWorkInProgressEffects && ((parentFiber.subtreeFlags & PassiveMask) !== NoFlags || enableProfilerTimer && enableComponentPerformanceTrack && parentFiber.actualDuration !== 0 && (parentFiber.alternate === null || parentFiber.alternate.child !== parentFiber.child));
  let child = parentFiber.child;
  while (child !== null) {
    if (enableProfilerTimer && enableComponentPerformanceTrack) {
      const nextSibling = child.sibling;
      reconnectPassiveEffects(finishedRoot, child, committedLanes, committedTransitions, childShouldIncludeWorkInProgressEffects, nextSibling !== null ? nextSibling.actualStartTime as unknown as number : endTime);
      child = nextSibling;
    } else {
      reconnectPassiveEffects(finishedRoot, child, committedLanes, committedTransitions, childShouldIncludeWorkInProgressEffects, endTime);
      child = child.sibling;
    }
  }
}
export function reconnectPassiveEffects(finishedRoot: FiberRoot, finishedWork: Fiber, committedLanes: Lanes, committedTransitions: Array<Transition> | null, includeWorkInProgressEffects: boolean, endTime: number) {
  const prevEffectStart = pushComponentEffectStart();
  const prevEffectDuration = pushComponentEffectDuration();
  const prevEffectErrors = pushComponentEffectErrors();
  const prevEffectDidSpawnUpdate = pushComponentEffectDidSpawnUpdate();
  const prevDeepEquality = pushDeepEquality();
  if (enableProfilerTimer && enableComponentPerformanceTrack && includeWorkInProgressEffects && (finishedWork.mode & ProfileMode) !== NoMode && finishedWork.actualStartTime as unknown as number > 0 && (finishedWork.flags & PerformedWork) !== NoFlags) {
    logComponentRender(finishedWork, finishedWork.actualStartTime as unknown as number, endTime, inHydratedSubtree, committedLanes);
  }
  const flags = finishedWork.flags;
  switch (finishedWork.tag) {
    case FunctionComponent:
    case ForwardRef:
    case SimpleMemoComponent:
      {
        recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects, endTime);
        commitHookPassiveMountEffects(finishedWork, HookPassive);
        break;
      }
    case LegacyHiddenComponent:
      {
        if (enableLegacyHidden) {
          recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects, endTime);
          if (includeWorkInProgressEffects && flags & Passive) {
            const instance: OffscreenInstance = (finishedWork.stateNode as OffscreenInstance);
            commitOffscreenPassiveMountEffects(finishedWork, instance);
          }
        }
        break;
      }
    case OffscreenComponent:
      {
        const instance: OffscreenInstance = (finishedWork.stateNode as OffscreenInstance);
        const nextState: OffscreenState | null = (finishedWork.memoizedState as OffscreenState | null);
        const isHidden = nextState !== null;
        if (isHidden) {
          if (instance._visibility & OffscreenPassiveEffectsConnected) {
            recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects, endTime);
          } else {
            recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, endTime);
          }
        } else {
          instance._visibility |= OffscreenPassiveEffectsConnected;
          recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects, endTime);
        }
        if (includeWorkInProgressEffects && flags & Passive) {
          commitOffscreenPassiveMountEffects(finishedWork, instance);
        }
        break;
      }
    case TracingMarkerComponent:
      {
        if (enableTransitionTracing) {
          recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects, endTime);
          if (includeWorkInProgressEffects && flags & Passive) {
            commitTracingMarkerPassiveMountEffect(finishedWork);
          }
          break;
        }
      }
    default:
      {
        recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects, endTime);
        break;
      }
  }
  if (enableProfilerTimer && enableProfilerCommitHooks && enableComponentPerformanceTrack && (finishedWork.mode & ProfileMode) !== NoMode && componentEffectStartTime >= 0 && componentEffectEndTime >= 0 && (componentEffectSpawnedUpdate || componentEffectDuration > 0.05)) {
    logComponentEffect(finishedWork, componentEffectStartTime, componentEffectEndTime, componentEffectDuration, componentEffectErrors);
  }
  popComponentEffectStart(prevEffectStart);
  popComponentEffectDuration(prevEffectDuration);
  popComponentEffectErrors(prevEffectErrors);
  popComponentEffectDidSpawnUpdate(prevEffectDidSpawnUpdate);
  popDeepEquality(prevDeepEquality);
}
function recursivelyTraverseAtomicPassiveEffects(finishedRoot: FiberRoot, parentFiber: Fiber, committedLanes: Lanes, committedTransitions: Array<Transition> | null, endTime: number) {
  if (parentFiber.subtreeFlags & PassiveMask || enableProfilerTimer && enableComponentPerformanceTrack && parentFiber.actualDuration !== 0 && (parentFiber.alternate === null || parentFiber.alternate.child !== parentFiber.child)) {
    let child = parentFiber.child;
    while (child !== null) {
      if (enableProfilerTimer && enableComponentPerformanceTrack) {
        const nextSibling = child.sibling;
        commitAtomicPassiveEffects(finishedRoot, child, committedLanes, committedTransitions, nextSibling !== null ? nextSibling.actualStartTime as unknown as number : endTime);
        child = nextSibling;
      } else {
        commitAtomicPassiveEffects(finishedRoot, child, committedLanes, committedTransitions, endTime);
        child = child.sibling;
      }
    }
  }
}
function commitAtomicPassiveEffects(finishedRoot: FiberRoot, finishedWork: Fiber, committedLanes: Lanes, committedTransitions: Array<Transition> | null, endTime: number) {
  const prevDeepEquality = pushDeepEquality();
  if (enableProfilerTimer && enableComponentPerformanceTrack && (finishedWork.mode & ProfileMode) !== NoMode && finishedWork.actualStartTime as unknown as number > 0 && (finishedWork.flags & PerformedWork) !== NoFlags) {
    logComponentRender(finishedWork, finishedWork.actualStartTime as unknown as number, endTime, inHydratedSubtree, committedLanes);
  }
  const flags = finishedWork.flags;
  switch (finishedWork.tag) {
    case OffscreenComponent:
      {
        recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, endTime);
        if (flags & Passive) {
          const instance: OffscreenInstance = (finishedWork.stateNode as OffscreenInstance);
          commitOffscreenPassiveMountEffects(finishedWork, instance);
        }
        break;
      }
    default:
      {
        recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, endTime);
        break;
      }
  }
  popDeepEquality(prevDeepEquality);
}
export function commitPassiveUnmountEffects(finishedWork: Fiber): void {
  resetComponentEffectTimers();
  commitPassiveUnmountOnFiber(finishedWork);
}
let suspenseyCommitFlag: Flags = ShouldSuspendCommit;
export function accumulateSuspenseyCommit(finishedWork: Fiber, committedLanes: Lanes, suspendedState: SuspendedState): void {
  resetAppearingViewTransitions();
  accumulateSuspenseyCommitOnFiber(finishedWork, committedLanes, suspendedState);
}
function recursivelyAccumulateSuspenseyCommit(parentFiber: Fiber, committedLanes: Lanes, suspendedState: SuspendedState): void {
  if (parentFiber.subtreeFlags & suspenseyCommitFlag) {
    let child = parentFiber.child;
    while (child !== null) {
      accumulateSuspenseyCommitOnFiber(child, committedLanes, suspendedState);
      child = child.sibling;
    }
  }
}
function accumulateSuspenseyCommitOnFiber(fiber: Fiber, committedLanes: Lanes, suspendedState: SuspendedState) {
  switch (fiber.tag) {
    case HostHoistable:
      {
        recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
        if (fiber.flags & suspenseyCommitFlag) {
          if (fiber.memoizedState !== null) {
            suspendResource(suspendedState, currentHoistableRoot as unknown, fiber.memoizedState, fiber.memoizedProps);
          } else {
            const instance = fiber.stateNode;
            const type = fiber.type;
            const props = fiber.memoizedProps;
            if (includesOnlySuspenseyCommitEligibleLanes(committedLanes) || maySuspendCommitInSyncRender(type, props)) {
              suspendInstance(suspendedState, instance, type, props);
            }
          }
        }
        break;
      }
    case HostComponent:
      {
        recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
        if (fiber.flags & suspenseyCommitFlag) {
          const instance = fiber.stateNode;
          const type = fiber.type;
          const props = fiber.memoizedProps;
          if (includesOnlySuspenseyCommitEligibleLanes(committedLanes) || maySuspendCommitInSyncRender(type, props)) {
            suspendInstance(suspendedState, instance, type, props);
          }
        }
        break;
      }
    case HostRoot:
    case HostPortal:
      {
        if (supportsResources) {
          const previousHoistableRoot = currentHoistableRoot;
          const container: Container = (fiber.stateNode as { containerInfo: Container }).containerInfo;
          currentHoistableRoot = (getHoistableRoot(container) as PanContainer | null);
          recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
          currentHoistableRoot = previousHoistableRoot;
        } else {
          recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
        }
        break;
      }
    case OffscreenComponent:
      {
        const isHidden = fiber.memoizedState as OffscreenState | null !== null;
        if (isHidden) {} else {
          const current = fiber.alternate;
          const wasHidden = current !== null && current.memoizedState as OffscreenState | null !== null;
          if (wasHidden) {
            const prevFlags = suspenseyCommitFlag;
            suspenseyCommitFlag = MaySuspendCommit;
            recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
            suspenseyCommitFlag = prevFlags;
          } else {
            recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
          }
        }
        break;
      }
    case ViewTransitionComponent:
      {
        if (enableViewTransition) {
          if ((fiber.flags & suspenseyCommitFlag) !== NoFlags) {
            const props: ViewTransitionProps = (fiber.memoizedProps as ViewTransitionProps);
            const name: string | null | undefined | "auto" = props.name;
            if (name != null && name !== "auto") {
              const state: ViewTransitionState = (fiber.stateNode as ViewTransitionState);
              state.paired = null;
              trackAppearingViewTransition(name, state);
            }
          }
          recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
          break;
        }
      }
    default:
      {
        recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
      }
  }
}
function detachAlternateSiblings(parentFiber: Fiber) {
  const previousFiber = parentFiber.alternate;
  if (previousFiber !== null) {
    let detachedChild = previousFiber.child;
    if (detachedChild !== null) {
      previousFiber.child = null;
      do {
        const detachedSibling: Fiber | null = detachedChild.sibling;
        detachedChild.sibling = null;
        detachedChild = detachedSibling;
      } while (detachedChild !== null);
    }
  }
}
function recursivelyTraversePassiveUnmountEffects(parentFiber: Fiber): void {
  const deletions = parentFiber.deletions;
  if ((parentFiber.flags & ChildDeletion) !== NoFlags) {
    if (deletions !== null) {
      for (let i = 0; i < deletions.length; i++) {
        const childToDelete = deletions[i];
        const prevEffectStart = pushComponentEffectStart();
        nextEffect = childToDelete;
        commitPassiveUnmountEffectsInsideOfDeletedTree_begin(childToDelete, parentFiber);
        if (enableProfilerTimer && enableProfilerCommitHooks && enableComponentPerformanceTrack && (childToDelete.mode & ProfileMode) !== NoMode && componentEffectStartTime >= 0 && componentEffectEndTime >= 0 && componentEffectEndTime - componentEffectStartTime > 0.05) {
          logComponentUnmount(childToDelete, componentEffectStartTime, componentEffectEndTime);
        }
        popComponentEffectStart(prevEffectStart);
      }
    }
    detachAlternateSiblings(parentFiber);
  }
  if (parentFiber.subtreeFlags & PassiveMask) {
    let child = parentFiber.child;
    while (child !== null) {
      commitPassiveUnmountOnFiber(child);
      child = child.sibling;
    }
  }
}
function commitPassiveUnmountOnFiber(finishedWork: Fiber): void {
  const prevEffectStart = pushComponentEffectStart();
  const prevEffectDuration = pushComponentEffectDuration();
  const prevEffectErrors = pushComponentEffectErrors();
  const prevEffectDidSpawnUpdate = pushComponentEffectDidSpawnUpdate();
  switch (finishedWork.tag) {
    case FunctionComponent:
    case ForwardRef:
    case SimpleMemoComponent:
      {
        recursivelyTraversePassiveUnmountEffects(finishedWork);
        if (finishedWork.flags & Passive) {
          commitHookPassiveUnmountEffects(finishedWork, finishedWork.return, HookPassive | HookHasEffect);
        }
        break;
      }
    case HostRoot:
      {
        const prevProfilerEffectDuration = pushNestedEffectDurations();
        recursivelyTraversePassiveUnmountEffects(finishedWork);
        if (enableProfilerTimer && enableProfilerCommitHooks) {
          const finishedRoot: FiberRoot = (finishedWork.stateNode as FiberRoot);
          finishedRoot.passiveEffectDuration += popNestedEffectDurations(prevProfilerEffectDuration);
        }
        break;
      }
    case Profiler:
      {
        const prevProfilerEffectDuration = pushNestedEffectDurations();
        recursivelyTraversePassiveUnmountEffects(finishedWork);
        if (enableProfilerTimer && enableProfilerCommitHooks) {
          const profilerInstance = finishedWork.stateNode;
          (profilerInstance as { passiveEffectDuration: number }).passiveEffectDuration += bubbleNestedEffectDurations(prevProfilerEffectDuration);
        }
        break;
      }
    case OffscreenComponent:
      {
        const instance: OffscreenInstance = (finishedWork.stateNode as OffscreenInstance);
        const nextState: OffscreenState | null = (finishedWork.memoizedState as OffscreenState | null);
        const isHidden = nextState !== null;
        if (isHidden && instance._visibility & OffscreenPassiveEffectsConnected && (finishedWork.return === null || finishedWork.return.tag !== SuspenseComponent)) {
          instance._visibility &= ~OffscreenPassiveEffectsConnected;
          recursivelyTraverseDisconnectPassiveEffects(finishedWork, true);
          if (enableProfilerTimer && enableProfilerCommitHooks && enableComponentPerformanceTrack && (finishedWork.mode & ProfileMode) !== NoMode && componentEffectStartTime >= 0 && componentEffectEndTime >= 0 && componentEffectEndTime - componentEffectStartTime > 0.05) {
            logComponentDisappeared(finishedWork, componentEffectStartTime, componentEffectEndTime);
          }
        } else {
          recursivelyTraversePassiveUnmountEffects(finishedWork);
        }
        break;
      }
    default:
      {
        recursivelyTraversePassiveUnmountEffects(finishedWork);
        break;
      }
  }
  if (enableProfilerTimer && enableProfilerCommitHooks && enableComponentPerformanceTrack && (finishedWork.mode & ProfileMode) !== NoMode && componentEffectStartTime >= 0 && componentEffectEndTime >= 0 && (componentEffectSpawnedUpdate || componentEffectDuration > 0.05)) {
    logComponentEffect(finishedWork, componentEffectStartTime, componentEffectEndTime, componentEffectDuration, componentEffectErrors);
  }
  popComponentEffectStart(prevEffectStart);
  popComponentEffectDuration(prevEffectDuration);
  popComponentEffectDidSpawnUpdate(prevEffectDidSpawnUpdate);
  popComponentEffectErrors(prevEffectErrors);
}
function recursivelyTraverseDisconnectPassiveEffects(parentFiber: Fiber, includeWorkInProgressEffects: boolean): void {
  const childShouldIncludeWorkInProgressEffects = includeWorkInProgressEffects && (parentFiber.subtreeFlags & PassiveMask) !== NoFlags;
  const deletions = parentFiber.deletions;
  if (includeWorkInProgressEffects && (parentFiber.flags & ChildDeletion) !== NoFlags) {
    if (deletions !== null) {
      for (let i = 0; i < deletions.length; i++) {
        const childToDelete = deletions[i];
        const prevEffectStart = pushComponentEffectStart();
        nextEffect = childToDelete;
        commitPassiveUnmountEffectsInsideOfDeletedTree_begin(childToDelete, parentFiber);
        if (enableProfilerTimer && enableProfilerCommitHooks && enableComponentPerformanceTrack && (childToDelete.mode & ProfileMode) !== NoMode && componentEffectStartTime >= 0 && componentEffectEndTime >= 0 && componentEffectEndTime - componentEffectStartTime > 0.05) {
          logComponentUnmount(childToDelete, componentEffectStartTime, componentEffectEndTime);
        }
        popComponentEffectStart(prevEffectStart);
      }
    }
    detachAlternateSiblings(parentFiber);
  }
  let child = parentFiber.child;
  while (child !== null) {
    disconnectPassiveEffect(child, childShouldIncludeWorkInProgressEffects);
    child = child.sibling;
  }
}
export function disconnectPassiveEffect(finishedWork: Fiber, includeWorkInProgressEffects: boolean): void {
  const prevEffectStart = pushComponentEffectStart();
  const prevEffectDuration = pushComponentEffectDuration();
  const prevEffectErrors = pushComponentEffectErrors();
  const prevEffectDidSpawnUpdate = pushComponentEffectDidSpawnUpdate();
  switch (finishedWork.tag) {
    case FunctionComponent:
    case ForwardRef:
    case SimpleMemoComponent:
      {
        commitHookPassiveUnmountEffects(finishedWork, finishedWork.return, HookPassive);
        recursivelyTraverseDisconnectPassiveEffects(finishedWork, includeWorkInProgressEffects);
        break;
      }
    case OffscreenComponent:
      {
        const instance: OffscreenInstance = (finishedWork.stateNode as OffscreenInstance);
        if (instance._visibility & OffscreenPassiveEffectsConnected) {
          instance._visibility &= ~OffscreenPassiveEffectsConnected;
          recursivelyTraverseDisconnectPassiveEffects(finishedWork, includeWorkInProgressEffects);
        } else {}
        break;
      }
    default:
      {
        recursivelyTraverseDisconnectPassiveEffects(finishedWork, includeWorkInProgressEffects);
        break;
      }
  }
  if (enableProfilerTimer && enableProfilerCommitHooks && enableComponentPerformanceTrack && (finishedWork.mode & ProfileMode) !== NoMode && componentEffectStartTime >= 0 && componentEffectEndTime >= 0 && (componentEffectSpawnedUpdate || componentEffectDuration > 0.05)) {
    logComponentEffect(finishedWork, componentEffectStartTime, componentEffectEndTime, componentEffectDuration, componentEffectErrors);
  }
  popComponentEffectStart(prevEffectStart);
  popComponentEffectDuration(prevEffectDuration);
  popComponentEffectDidSpawnUpdate(prevEffectDidSpawnUpdate);
  popComponentEffectErrors(prevEffectErrors);
}
function commitPassiveUnmountEffectsInsideOfDeletedTree_begin(deletedSubtreeRoot: Fiber, nearestMountedAncestor: Fiber | null) {
  while (nextEffect !== null) {
    const fiber = nextEffect;
    commitPassiveUnmountInsideDeletedTreeOnFiber(fiber, nearestMountedAncestor);
    const child = fiber.child;
    if (child !== null) {
      child.return = fiber;
      nextEffect = child;
    } else {
      commitPassiveUnmountEffectsInsideOfDeletedTree_complete(deletedSubtreeRoot);
    }
  }
}
function commitPassiveUnmountEffectsInsideOfDeletedTree_complete(deletedSubtreeRoot: Fiber) {
  while (nextEffect !== null) {
    const fiber = nextEffect;
    const sibling = fiber.sibling;
    const returnFiber = fiber.return;
    detachFiberAfterEffects(fiber);
    if (fiber === deletedSubtreeRoot) {
      nextEffect = null;
      return;
    }
    if (sibling !== null) {
      sibling.return = returnFiber;
      nextEffect = sibling;
      return;
    }
    nextEffect = returnFiber;
  }
}
function commitPassiveUnmountInsideDeletedTreeOnFiber(current: Fiber, nearestMountedAncestor: Fiber | null): void {
  const prevEffectStart = pushComponentEffectStart();
  const prevEffectDuration = pushComponentEffectDuration();
  const prevEffectErrors = pushComponentEffectErrors();
  const prevEffectDidSpawnUpdate = pushComponentEffectDidSpawnUpdate();
  switch (current.tag) {
    case FunctionComponent:
    case ForwardRef:
    case SimpleMemoComponent:
      {
        commitHookPassiveUnmountEffects(current, nearestMountedAncestor, HookPassive);
        break;
      }
    case SuspenseComponent:
      {
        if (enableTransitionTracing) {
          const offscreenFiber: Fiber = current.child as Fiber;
          const instance: OffscreenInstance = (offscreenFiber.stateNode as OffscreenInstance);
          const transitions = instance._transitions;
          if (transitions !== null) {
            const abortReason: TransitionAbort = {
              reason: "suspense",
              name: (current.memoizedProps as { name: string }).name || null
            };
            if (current.memoizedState === null || (current.memoizedState as Record<string | symbol, unknown>).dehydrated === null) {
              abortParentMarkerTransitionsForDeletedFiber(offscreenFiber, abortReason, transitions, instance, true);
              if (nearestMountedAncestor !== null) {
                abortParentMarkerTransitionsForDeletedFiber(nearestMountedAncestor, abortReason, transitions, instance, false);
              }
            }
          }
        }
        break;
      }
    case TracingMarkerComponent:
      {
        if (enableTransitionTracing) {
          const instance: TracingMarkerInstance = (current.stateNode as TracingMarkerInstance);
          const transitions = instance.transitions;
          if (transitions !== null) {
            const abortReason: TransitionAbort = {
              reason: "marker",
              name: (current.memoizedProps as { name: string }).name
            };
            abortParentMarkerTransitionsForDeletedFiber(current, abortReason, transitions, null, true);
            if (nearestMountedAncestor !== null) {
              abortParentMarkerTransitionsForDeletedFiber(nearestMountedAncestor, abortReason, transitions, null, false);
            }
          }
        }
        break;
      }
  }
  if (enableProfilerTimer && enableProfilerCommitHooks && enableComponentPerformanceTrack && (current.mode & ProfileMode) !== NoMode && componentEffectStartTime >= 0 && componentEffectEndTime >= 0 && (componentEffectSpawnedUpdate || componentEffectDuration > 0.05)) {
    logComponentEffect(current, componentEffectStartTime, componentEffectEndTime, componentEffectDuration, componentEffectErrors);
  }
  popComponentEffectStart(prevEffectStart);
  popComponentEffectDuration(prevEffectDuration);
  popComponentEffectDidSpawnUpdate(prevEffectDidSpawnUpdate);
  popComponentEffectErrors(prevEffectErrors);
}