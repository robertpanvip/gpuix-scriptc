import type { Fiber, FiberRoot } from "./ReactInternalTypes";
import type { RootState } from "./ReactFiberRoot";
import type { Lanes, Lane } from "./ReactFiberLane";
import type { ReactScopeInstance, ReactContext } from "shared/ReactTypes";
import type { Instance, Type, Props, Container, ChildSet, Resource } from "./ReactFiberConfig";
import type { ActivityState } from "./ReactFiberActivityComponent";
import type { SuspenseState, SuspenseListRenderState, RetryQueue } from "./ReactFiberSuspenseComponent";
import type { OffscreenState, OffscreenQueue } from "./ReactFiberOffscreenComponent";
import type { TracingMarkerInstance } from "./ReactFiberTracingMarkerComponent";
import { enableLegacyHidden, enableSuspenseCallback, enableScopeAPI, enableProfilerTimer, enableTransitionTracing, passChildrenWhenCloningPersistedNodes, enableViewTransition, disableClientCache, enableViewTransitionParentEnterExit, enableSuspenseyImages, enableSuspenseThrottleConfig } from "shared/ReactFeatureFlags";
import { now } from "./Scheduler";
import { FunctionComponent, ClassComponent, HostRoot, HostComponent, HostHoistable, HostSingleton, HostText, HostPortal, ContextProvider, ContextConsumer, ForwardRef, Fragment, Mode, Profiler, SuspenseComponent, SuspenseListComponent, MemoComponent, SimpleMemoComponent, LazyComponent, ScopeComponent, OffscreenComponent, LegacyHiddenComponent, TracingMarkerComponent, ViewTransitionComponent, ActivityComponent } from "./ReactWorkTags";
import { NoMode, ProfileMode, SuspenseyImagesMode } from "./ReactTypeOfMode";
import { Placement, Update, Visibility, NoFlags, DidCapture, Snapshot, ChildDeletion, StaticMask, Passive, ForceClientRender, MaySuspendCommit, ScheduleRetry, ShouldSuspendCommit, Cloned, ViewTransitionStatic, ViewTransitionStaticParent, Hydrate, PortalStatic } from "./ReactFiberFlags";
import { createInstance, createTextInstance, resolveSingletonInstance, appendInitialChild, finalizeInitialChildren, finalizeHydratedChildren, supportsMutation, supportsPersistence, supportsResources, supportsSingletons, cloneInstance, cloneTextInstance, cloneHiddenInstance, cloneHiddenTextInstance, createContainerChildSet, appendChildToContainerChildSet, finalizeContainerChildren, preparePortalMount, prepareScopeUpdate, maySuspendCommit, maySuspendCommitOnUpdate, maySuspendCommitInSyncRender, mayResourceSuspendCommit, preloadInstance, preloadResource } from "./ReactFiberConfig";
import { getRootHostContainer, popHostContext, getHostContext, popHostContainer } from "./ReactFiberHostContext";
import { suspenseStackCursor, popSuspenseListContext, popSuspenseHandler, pushSuspenseListContext, pushSuspenseListCatch, setShallowSuspenseListContext, ForceSuspenseFallback, setDefaultShallowSuspenseListContext } from "./ReactFiberSuspenseContext";
import { isCurrentTreeHidden, popHiddenContext } from "./ReactFiberHiddenContext";
import { getLaneStorageOfPosition } from "./ReactFiberLaneStorage";
import { findFirstSuspended } from "./ReactFiberSuspenseComponent";
import { isContextProvider as isLegacyContextProvider, popContext as popLegacyContext, popTopLevelContextObject as popTopLevelLegacyContextObject } from "./ReactFiberLegacyContext";
import { popProvider } from "./ReactFiberNewContext";
import { prepareToHydrateHostInstance, prepareToHydrateHostTextInstance, prepareToHydrateHostActivityInstance, prepareToHydrateHostSuspenseInstance, popHydrationState, resetHydrationState, getIsHydrating, upgradeHydrationErrorsToRecoverable, emitPendingHydrationWarnings } from "./ReactFiberHydrationContext";
import { renderHasNotSuspendedYet, getRenderTargetTime, getWorkInProgressTransitions, shouldRemainOnPreviousScreen, markSpawnedRetryLane, trackSuspenseBoundaryRetry } from "./ReactFiberWorkLoop";
import { OffscreenLane, SomeRetryLane, NoLanes, includesSomeLane, mergeLanes, claimNextRetryLane, includesOnlySuspenseyCommitEligibleLanes } from "./ReactFiberLane";
import { resetChildFibers } from "./ReactChildFiber";
import { createScopeInstance } from "./ReactFiberScope";
import { transferActualDuration } from "./ReactProfilerTimer";
import { popTreeContext, pushTreeFork } from "./ReactFiberTreeContext";
import { popRootTransition, popTransition } from "./ReactFiberTransition";
import { popMarkerInstance, popRootMarkerInstance } from "./ReactFiberTracingMarkerComponent";
import { suspendCommit } from "./ReactFiberThenable";
import type { Flags } from "./ReactFiberFlags";
function markUpdate(workInProgress: Fiber) {
  workInProgress.flags |= Update;
}
function markCloned(workInProgress: Fiber) {
  if (supportsPersistence) {
    workInProgress.flags |= Cloned;
  }
}
function doesRequireClone(current: null | Fiber, completedWork: Fiber) {
  const didBailout = current !== null && current.child === completedWork.child;
  if (didBailout) {
    return false;
  }
  if ((completedWork.flags & ChildDeletion) !== NoFlags) {
    return true;
  }
  let child = completedWork.child;
  while (child !== null) {
    const checkedFlags = Cloned | Visibility | Placement | ChildDeletion;
    if ((child.flags & checkedFlags) !== NoFlags || (child.subtreeFlags & checkedFlags) !== NoFlags) {
      return true;
    }
    child = child.sibling;
  }
  return false;
}
function appendAllChildren(parent: Instance, workInProgress: Fiber, needsVisibilityToggle: boolean, isHidden: boolean) {
  if (supportsMutation) {
    let node = workInProgress.child;
    while (node !== null) {
      if (node.tag === HostComponent || node.tag === HostText) {
        appendInitialChild(parent, (node.stateNode as HostNode | HostTextNode));
      } else if (node.tag === HostPortal || (supportsSingletons ? node.tag === HostSingleton : false)) {} else if (node.child !== null) {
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
  } else if (supportsPersistence) {
    let node = workInProgress.child;
    while (node !== null) {
      if (node.tag === HostComponent) {
        let instance = node.stateNode;
        if (needsVisibilityToggle && isHidden) {
          const props = node.memoizedProps;
          const type = node.type;
          instance = cloneHiddenInstance(instance, type, props);
        }
        appendInitialChild(parent, (instance as HostNode | HostTextNode));
      } else if (node.tag === HostText) {
        let instance = node.stateNode;
        if (needsVisibilityToggle && isHidden) {
          const text = node.memoizedProps;
          instance = cloneHiddenTextInstance(instance, text);
        }
        appendInitialChild(parent, (instance as HostNode | HostTextNode));
      } else if (node.tag === HostPortal) {} else if (node.tag === OffscreenComponent && node.memoizedState !== null) {
        const child = node.child;
        if (child !== null) {
          child.return = node;
        }
        appendAllChildren(parent, node, true, true);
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
}
function appendAllChildrenToContainer(containerChildSet: ChildSet, workInProgress: Fiber, needsVisibilityToggle: boolean, isHidden: boolean): boolean {
  let hasOffscreenComponentChild = false;
  if (supportsPersistence) {
    let node = workInProgress.child;
    while (node !== null) {
      if (node.tag === HostComponent) {
        let instance = node.stateNode;
        if (needsVisibilityToggle && isHidden) {
          const props = node.memoizedProps;
          const type = node.type;
          instance = cloneHiddenInstance(instance, type, props);
        }
        appendChildToContainerChildSet(containerChildSet, instance);
      } else if (node.tag === HostText) {
        let instance = node.stateNode;
        if (needsVisibilityToggle && isHidden) {
          const text = node.memoizedProps;
          instance = cloneHiddenTextInstance(instance, text);
        }
        appendChildToContainerChildSet(containerChildSet, instance);
      } else if (node.tag === HostPortal) {} else if (node.tag === OffscreenComponent && node.memoizedState !== null) {
        const child = node.child;
        if (child !== null) {
          child.return = node;
        }
        appendAllChildrenToContainer(containerChildSet, node, true, true);
        hasOffscreenComponentChild = true;
      } else if (node.child !== null) {
        node.child.return = node;
        node = node.child;
        continue;
      }
      node = node as Fiber;
      if (node === workInProgress) {
        return hasOffscreenComponentChild;
      }
      while (node.sibling === null) {
        if (node.return === null || node.return === workInProgress) {
          return hasOffscreenComponentChild;
        }
        node = node.return;
      }
      node.sibling.return = node.return;
      node = node.sibling;
    }
  }
  return hasOffscreenComponentChild;
}
function updateHostContainer(current: null | Fiber, workInProgress: Fiber) {
  if (supportsPersistence) {
    if (doesRequireClone(current, workInProgress)) {
      const portalOrRoot: {
        containerInfo: Container;
        pendingChildren: ChildSet;
      } = (workInProgress.stateNode as { containerInfo: PanContainer; pendingChildren: ChildSet; });
      const container = portalOrRoot.containerInfo;
      const newChildSet = createContainerChildSet();
      appendAllChildrenToContainer((newChildSet as ChildSet), workInProgress, false, false);
      portalOrRoot.pendingChildren = (newChildSet as ChildSet);
      markUpdate(workInProgress);
      finalizeContainerChildren(container, newChildSet);
    }
  }
}
function updateHostComponent(current: Fiber, workInProgress: Fiber, type: Type, newProps: Props, renderLanes: Lanes) {
  if (supportsMutation) {
    const oldProps = current.memoizedProps;
    if (oldProps === newProps) {
      return;
    }
    markUpdate(workInProgress);
  } else if (supportsPersistence) {
    const currentInstance = current.stateNode;
    const oldProps = current.memoizedProps;
    const requiresClone = doesRequireClone(current, workInProgress);
    if (!requiresClone && oldProps === newProps) {
      workInProgress.stateNode = currentInstance;
      return;
    }
    const currentHostContext = getHostContext();
    let newChildSet: unknown = null;
    let hasOffscreenComponentChild = false;
    if (requiresClone && passChildrenWhenCloningPersistedNodes) {
      markCloned(workInProgress);
      newChildSet = createContainerChildSet();
      hasOffscreenComponentChild = appendAllChildrenToContainer((newChildSet as ChildSet), workInProgress, false, false);
    }
    const newInstance = cloneInstance(currentInstance, type, oldProps, newProps, !requiresClone, !hasOffscreenComponentChild ? newChildSet : undefined);
    if (newInstance === currentInstance) {
      workInProgress.stateNode = currentInstance;
      return;
    } else {
      markCloned(workInProgress);
    }
    if (finalizeInitialChildren((newInstance as HostNode), type, newProps, currentHostContext)) {
      markUpdate(workInProgress);
    }
    workInProgress.stateNode = newInstance;
    if (requiresClone && (!passChildrenWhenCloningPersistedNodes || hasOffscreenComponentChild)) {
      appendAllChildren((newInstance as HostNode), workInProgress, false, false);
    }
  }
}
function preloadInstanceAndSuspendIfNeeded(workInProgress: Fiber, type: Type, oldProps: null | Props, newProps: Props, renderLanes: Lanes) {
  const maySuspend = (enableSuspenseyImages || (workInProgress.mode & SuspenseyImagesMode) !== NoMode) && maySuspendCommit(type, newProps);
  if (!maySuspend) {
    workInProgress.flags &= ~MaySuspendCommit;
    return;
  }
  workInProgress.flags |= MaySuspendCommit;
  if (oldProps !== null && !maySuspendCommitOnUpdate(type, oldProps, newProps)) {
    return;
  }
  if (includesOnlySuspenseyCommitEligibleLanes(renderLanes) || maySuspendCommitInSyncRender(type, newProps)) {
    const isReady = preloadInstance(workInProgress.stateNode, type, newProps);
    if (!isReady) {
      if (shouldRemainOnPreviousScreen()) {
        workInProgress.flags |= ShouldSuspendCommit;
      } else {
        suspendCommit();
      }
    } else {
      workInProgress.flags |= ShouldSuspendCommit;
    }
  }
}
function preloadResourceAndSuspendIfNeeded(workInProgress: Fiber, resource: Resource, type: Type, props: Props, renderLanes: Lanes) {
  if (!mayResourceSuspendCommit(resource)) {
    workInProgress.flags &= ~MaySuspendCommit;
    return;
  }
  workInProgress.flags |= MaySuspendCommit;
  const isReady = preloadResource(resource);
  if (!isReady) {
    if (shouldRemainOnPreviousScreen()) {
      workInProgress.flags |= ShouldSuspendCommit;
    } else {
      suspendCommit();
    }
  }
}
function scheduleRetryEffect(workInProgress: Fiber, retryQueue: RetryQueue | null) {
  const wakeables = retryQueue;
  if (wakeables !== null) {
    workInProgress.flags |= Update;
  }
  if (workInProgress.flags & ScheduleRetry) {
    const retryLane = workInProgress.tag !== OffscreenComponent ? claimNextRetryLane() : OffscreenLane;
    workInProgress.lanes = mergeLanes(workInProgress.lanes, retryLane);
    markSpawnedRetryLane(retryLane);
  }
}
function updateHostText(current: Fiber, workInProgress: Fiber, oldText: string, newText: string) {
  if (supportsMutation) {
    if (oldText !== newText) {
      markUpdate(workInProgress);
    }
  } else if (supportsPersistence) {
    if (oldText !== newText) {
      const rootContainerInstance = getRootHostContainer();
      const currentHostContext = getHostContext();
      markCloned(workInProgress);
      workInProgress.stateNode = cloneTextInstance != null ? cloneTextInstance(current.stateNode, newText, rootContainerInstance, currentHostContext, workInProgress) : createTextInstance(newText, rootContainerInstance, currentHostContext, workInProgress);
    } else {
      workInProgress.stateNode = current.stateNode;
    }
  }
}
function completeSuspenseList(workInProgress: Fiber, renderState: SuspenseListRenderState) {
  if (!disableClientCache) {
    const laneStorage = (workInProgress.flags & DidCapture) !== NoFlags ? renderState.laneStorage ?? getLaneStorageOfPosition() : null;
    if (laneStorage !== renderState.laneStorage) {
      const newRenderState: SuspenseListRenderState = {
        laneStorage: laneStorage,
        isBackwards: renderState.isBackwards,
        rendering: renderState.rendering,
        renderingStartTime: renderState.renderingStartTime,
        last: renderState.last,
        tail: renderState.tail,
        tailMode: renderState.tailMode,
        treeForkCount: renderState.treeForkCount
      };
      workInProgress.memoizedState = newRenderState;
    }
  }
  bubbleProperties(workInProgress);
}
function cutOffTailIfNeeded(renderState: SuspenseListRenderState, hasRenderedATailFallback: boolean) {
  if (getIsHydrating()) {
    return;
  }
  switch (renderState.tailMode) {
    case "visible":
      {
        break;
      }
    case "collapsed":
      {
        let tailNode = renderState.tail;
        let lastTailNode: unknown = null;
        while (tailNode !== null) {
          if (tailNode.alternate !== null) {
            lastTailNode = tailNode;
          }
          tailNode = tailNode.sibling;
        }
        if (lastTailNode === null) {
          if (!hasRenderedATailFallback && renderState.tail !== null) {
            renderState.tail.sibling = null;
          } else {
            renderState.tail = null;
          }
        } else {
          (lastTailNode! as Record<string | symbol, unknown>).sibling = null;
        }
        break;
      }
    case "hidden":
    default:
      {
        let tailNode = renderState.tail;
        let lastTailNode: unknown = null;
        while (tailNode !== null) {
          if (tailNode.alternate !== null) {
            lastTailNode = tailNode;
          }
          tailNode = tailNode.sibling;
        }
        if (lastTailNode === null) {
          renderState.tail = null;
        } else {
          (lastTailNode! as Record<string | symbol, unknown>).sibling = null;
        }
        break;
      }
  }
}
function isOnlyNewMounts(tail: Fiber): boolean {
  let fiber: null | Fiber = tail;
  while (fiber !== null) {
    if (fiber.alternate !== null) {
      return false;
    }
    fiber = fiber.sibling;
  }
  return true;
}
function bubbleProperties(completedWork: Fiber) {
  const didBailout = completedWork.alternate !== null && completedWork.alternate.child === completedWork.child;
  let newChildLanes: Lanes = NoLanes;
  let subtreeFlags: Flags = NoFlags;
  if (!didBailout) {
    if (enableProfilerTimer && (completedWork.mode & ProfileMode) !== NoMode) {
      let actualDuration = completedWork.actualDuration;
      let treeBaseDuration = completedWork.selfBaseDuration as unknown as number;
      let child = completedWork.child;
      while (child !== null) {
        newChildLanes = mergeLanes(newChildLanes, mergeLanes(child.lanes, child.childLanes));
        subtreeFlags |= child.subtreeFlags;
        subtreeFlags |= child.flags;
        actualDuration! += child.actualDuration!;
        treeBaseDuration += child.treeBaseDuration!;
        child = child.sibling;
      }
      completedWork.actualDuration = actualDuration;
      completedWork.treeBaseDuration = treeBaseDuration;
    } else {
      let child = completedWork.child;
      while (child !== null) {
        newChildLanes = mergeLanes(newChildLanes, mergeLanes(child.lanes, child.childLanes));
        subtreeFlags |= child.subtreeFlags;
        subtreeFlags |= child.flags;
        child.return = completedWork;
        child = child.sibling;
      }
    }
    completedWork.subtreeFlags |= subtreeFlags;
  } else {
    if (enableProfilerTimer && (completedWork.mode & ProfileMode) !== NoMode) {
      let treeBaseDuration = completedWork.selfBaseDuration as unknown as number;
      let child = completedWork.child;
      while (child !== null) {
        newChildLanes = mergeLanes(newChildLanes, mergeLanes(child.lanes, child.childLanes));
        subtreeFlags |= child.subtreeFlags & StaticMask;
        subtreeFlags |= child.flags & StaticMask;
        treeBaseDuration += child.treeBaseDuration!;
        child = child.sibling;
      }
      completedWork.treeBaseDuration = treeBaseDuration;
    } else {
      let child = completedWork.child;
      while (child !== null) {
        newChildLanes = mergeLanes(newChildLanes, mergeLanes(child.lanes, child.childLanes));
        subtreeFlags |= child.subtreeFlags & StaticMask;
        subtreeFlags |= child.flags & StaticMask;
        child.return = completedWork;
        child = child.sibling;
      }
    }
    completedWork.subtreeFlags |= subtreeFlags;
  }
  completedWork.childLanes = newChildLanes;
  return didBailout;
}
function completeDehydratedActivityBoundary(current: Fiber | null, workInProgress: Fiber, nextState: ActivityState | null): boolean {
  const wasHydrated = popHydrationState(workInProgress);
  if (nextState !== null) {
    if (current === null) {
      if (!wasHydrated) {
        throw new Error("A dehydrated suspense component was completed without a hydrated node. " + "This is probably a bug in React.");
      }
      prepareToHydrateHostActivityInstance(workInProgress);
      bubbleProperties(workInProgress);
      if (enableProfilerTimer) {
        if ((workInProgress.mode & ProfileMode) !== NoMode) {
          const isTimedOutSuspense = nextState !== null;
          if (isTimedOutSuspense) {
            const primaryChildFragment = workInProgress.child;
            if (primaryChildFragment !== null) {
              workInProgress.treeBaseDuration! -= primaryChildFragment.treeBaseDuration as unknown as number;
            }
          }
        }
      }
      return false;
    } else {
      emitPendingHydrationWarnings();
      resetHydrationState();
      if ((workInProgress.flags & DidCapture) === NoFlags) {
        nextState = workInProgress.memoizedState = null;
      }
      workInProgress.flags |= Update;
      bubbleProperties(workInProgress);
      if (enableProfilerTimer) {
        if ((workInProgress.mode & ProfileMode) !== NoMode) {
          const isTimedOutSuspense = nextState !== null;
          if (isTimedOutSuspense) {
            const primaryChildFragment = workInProgress.child;
            if (primaryChildFragment !== null) {
              workInProgress.treeBaseDuration! -= primaryChildFragment.treeBaseDuration as unknown as number;
            }
          }
        }
      }
      return false;
    }
  } else {
    const hydrationErrors = upgradeHydrationErrorsToRecoverable();
    if (current !== null && current.memoizedState !== null) {
      const prevState: ActivityState = (current.memoizedState as ActivityState);
      prevState.hydrationErrors = hydrationErrors;
    }
    return true;
  }
}
function completeDehydratedSuspenseBoundary(current: Fiber | null, workInProgress: Fiber, nextState: SuspenseState | null): boolean {
  const wasHydrated = popHydrationState(workInProgress);
  if (nextState !== null && nextState.dehydrated !== null) {
    if (current === null) {
      if (!wasHydrated) {
        throw new Error("A dehydrated suspense component was completed without a hydrated node. " + "This is probably a bug in React.");
      }
      prepareToHydrateHostSuspenseInstance(workInProgress);
      bubbleProperties(workInProgress);
      if (enableProfilerTimer) {
        if ((workInProgress.mode & ProfileMode) !== NoMode) {
          const isTimedOutSuspense = nextState !== null;
          if (isTimedOutSuspense) {
            const primaryChildFragment = workInProgress.child;
            if (primaryChildFragment !== null) {
              workInProgress.treeBaseDuration! -= primaryChildFragment.treeBaseDuration as unknown as number;
            }
          }
        }
      }
      return false;
    } else {
      emitPendingHydrationWarnings();
      resetHydrationState();
      if ((workInProgress.flags & DidCapture) === NoFlags) {
        nextState = workInProgress.memoizedState = null;
      }
      workInProgress.flags |= Update;
      bubbleProperties(workInProgress);
      if (enableProfilerTimer) {
        if ((workInProgress.mode & ProfileMode) !== NoMode) {
          const isTimedOutSuspense = nextState !== null;
          if (isTimedOutSuspense) {
            const primaryChildFragment = workInProgress.child;
            if (primaryChildFragment !== null) {
              workInProgress.treeBaseDuration! -= primaryChildFragment.treeBaseDuration as unknown as number;
            }
          }
        }
      }
      return false;
    }
  } else {
    const hydrationErrors = upgradeHydrationErrorsToRecoverable();
    if (current !== null && current.memoizedState !== null) {
      const prevState: SuspenseState = (current.memoizedState as SuspenseState);
      prevState.hydrationErrors = hydrationErrors;
    }
    return true;
  }
}
function completeWork(current: Fiber | null, workInProgress: Fiber, renderLanes: Lanes): Fiber | null {
  const newProps = workInProgress.pendingProps;
  popTreeContext(workInProgress);
  switch (workInProgress.tag) {
    case LazyComponent:
    case SimpleMemoComponent:
    case FunctionComponent:
    case ForwardRef:
    case Fragment:
    case Mode:
    case Profiler:
    case ContextConsumer:
    case MemoComponent:
      bubbleProperties(workInProgress);
      return null;
    case ClassComponent:
      {
        const Component = workInProgress.type;
        if (isLegacyContextProvider((Component as Function))) {
          popLegacyContext(workInProgress);
        }
        bubbleProperties(workInProgress);
        return null;
      }
    case HostRoot:
      {
        const fiberRoot = workInProgress.stateNode as FiberRoot;
        if (enableTransitionTracing) {
          const transitions = getWorkInProgressTransitions();
          if (transitions !== null) {
            workInProgress.flags |= Passive;
          }
        }
        if (enableTransitionTracing) {
          popRootMarkerInstance(workInProgress);
        }
        popRootTransition(workInProgress, fiberRoot, renderLanes);
        popHostContainer(workInProgress);
        popTopLevelLegacyContextObject(workInProgress);
        if (fiberRoot.pendingContext) {
          fiberRoot.context = fiberRoot.pendingContext;
          fiberRoot.pendingContext = null;
        }
        if (current === null || current.child === null) {
          const wasHydrated = popHydrationState(workInProgress);
          if (wasHydrated) {
            emitPendingHydrationWarnings();
            markUpdate(workInProgress);
          } else {
            if (current !== null) {
              const prevState: RootState = (current.memoizedState as RootState);
              if (!prevState.isDehydrated || (workInProgress.flags & ForceClientRender) !== NoFlags) {
                workInProgress.flags |= Snapshot;
                upgradeHydrationErrorsToRecoverable();
              }
            }
          }
        }
        updateHostContainer(current, workInProgress);
        bubbleProperties(workInProgress);
        if (enableTransitionTracing) {
          if ((workInProgress.subtreeFlags & Visibility) !== NoFlags) {
            workInProgress.flags |= Passive;
          }
        }
        return null;
      }
    case HostHoistable:
      {
        if (supportsResources) {
          const type = workInProgress.type;
          const nextResource: Resource | null = workInProgress.memoizedState;
          if (current === null) {
            markUpdate(workInProgress);
            if (nextResource !== null) {
              bubbleProperties(workInProgress);
              preloadResourceAndSuspendIfNeeded(workInProgress, nextResource, (type as string), (newProps as Props), renderLanes);
              return null;
            } else {
              bubbleProperties(workInProgress);
              preloadInstanceAndSuspendIfNeeded(workInProgress, (type as string), null, (newProps as Props), renderLanes);
              return null;
            }
          } else {
            if (nextResource) {
              if (nextResource !== current.memoizedState) {
                markUpdate(workInProgress);
                bubbleProperties(workInProgress);
                preloadResourceAndSuspendIfNeeded(workInProgress, nextResource, (type as string), (newProps as Props), renderLanes);
                return null;
              } else {
                bubbleProperties(workInProgress);
                workInProgress.flags &= ~MaySuspendCommit;
                return null;
              }
            } else {
              const oldProps = current.memoizedProps;
              if (supportsMutation) {
                if (oldProps !== newProps) {
                  markUpdate(workInProgress);
                }
              } else {
                updateHostComponent(current, workInProgress, (type as string), (newProps as Props), renderLanes);
              }
              bubbleProperties(workInProgress);
              preloadInstanceAndSuspendIfNeeded(workInProgress, (type as string), (oldProps as Props | null), (newProps as Props), renderLanes);
              return null;
            }
          }
        }
      }
    case HostSingleton:
      {
        if (supportsSingletons) {
          popHostContext(workInProgress);
          const rootContainerInstance = getRootHostContainer();
          const type = workInProgress.type;
          if (current !== null && workInProgress.stateNode != null) {
            if (supportsMutation) {
              const oldProps = current.memoizedProps;
              if (oldProps !== newProps) {
                markUpdate(workInProgress);
              }
            } else {
              updateHostComponent(current, workInProgress, (type as string), (newProps as Props), renderLanes);
            }
          } else {
            if (!newProps) {
              if (workInProgress.stateNode === null) {
                throw new Error("We must have new props for new mounts. This error is likely " + "caused by a bug in React. Please file an issue.");
              }
              bubbleProperties(workInProgress);
              if (enableViewTransition) {
                workInProgress.subtreeFlags &= ~ViewTransitionStatic;
              }
              return null;
            }
            const currentHostContext = getHostContext();
            const wasHydrated = popHydrationState(workInProgress);
            let instance: Instance;
            if (wasHydrated) {
              prepareToHydrateHostInstance(workInProgress, currentHostContext);
              instance = (workInProgress.stateNode as HostNode);
            } else {
              instance = (resolveSingletonInstance(type, newProps, rootContainerInstance, currentHostContext, true) as HostNode);
              workInProgress.stateNode = instance;
              markUpdate(workInProgress);
            }
          }
          bubbleProperties(workInProgress);
          if (enableViewTransition) {
            workInProgress.subtreeFlags &= ~ViewTransitionStatic;
          }
          return null;
        }
      }
    case HostComponent:
      {
        popHostContext(workInProgress);
        const type = workInProgress.type;
        if (current !== null && workInProgress.stateNode != null) {
          updateHostComponent(current, workInProgress, (type as string), (newProps as Props), renderLanes);
        } else {
          if (!newProps) {
            if (workInProgress.stateNode === null) {
              throw new Error("We must have new props for new mounts. This error is likely " + "caused by a bug in React. Please file an issue.");
            }
            bubbleProperties(workInProgress);
            if (enableViewTransition) {
              workInProgress.subtreeFlags &= ~ViewTransitionStatic;
            }
            return null;
          }
          const currentHostContext = getHostContext();
          const wasHydrated = popHydrationState(workInProgress);
          if (wasHydrated) {
            prepareToHydrateHostInstance(workInProgress, currentHostContext);
            if (finalizeHydratedChildren(workInProgress.stateNode, type, newProps, currentHostContext)) {
              workInProgress.flags |= Hydrate;
            }
          } else {
            const rootContainerInstance = getRootHostContainer();
            const instance = createInstance((type as string), (newProps as Props), rootContainerInstance, currentHostContext, workInProgress);
            markCloned(workInProgress);
            appendAllChildren(instance, workInProgress, false, false);
            workInProgress.stateNode = instance;
            if (finalizeInitialChildren(instance, (type as string), (newProps as Props), currentHostContext)) {
              markUpdate(workInProgress);
            }
          }
        }
        bubbleProperties(workInProgress);
        if (enableViewTransition) {
          workInProgress.subtreeFlags &= ~ViewTransitionStatic;
        }
        preloadInstanceAndSuspendIfNeeded(workInProgress, (workInProgress.type as string), (current === null ? null : current.memoizedProps as Props | null), (workInProgress.pendingProps as Props), renderLanes);
        return null;
      }
    case HostText:
      {
        const newText = newProps;
        if (current && workInProgress.stateNode != null) {
          const oldText = current.memoizedProps;
          updateHostText(current, workInProgress, (oldText as string), (newText as string));
        } else {
          if (typeof newText !== "string") {
            if (workInProgress.stateNode === null) {
              throw new Error("We must have new props for new mounts. This error is likely " + "caused by a bug in React. Please file an issue.");
            }
          }
          const rootContainerInstance = getRootHostContainer();
          const currentHostContext = getHostContext();
          const wasHydrated = popHydrationState(workInProgress);
          if (wasHydrated) {
            prepareToHydrateHostTextInstance(workInProgress);
          } else {
            markCloned(workInProgress);
            workInProgress.stateNode = createTextInstance((newText as string), rootContainerInstance, currentHostContext, workInProgress);
          }
        }
        bubbleProperties(workInProgress);
        return null;
      }
    case ActivityComponent:
      {
        const nextState: null | ActivityState = (workInProgress.memoizedState as ActivityState | null);
        if (current === null || current.memoizedState !== null) {
          const fallthroughToNormalOffscreenPath = completeDehydratedActivityBoundary(current, workInProgress, nextState);
          if (!fallthroughToNormalOffscreenPath) {
            if (workInProgress.flags & ForceClientRender) {
              popSuspenseHandler(workInProgress);
              return workInProgress;
            } else {
              popSuspenseHandler(workInProgress);
              return null;
            }
          }
          if ((workInProgress.flags & DidCapture) !== NoFlags) {
            throw new Error("Client rendering an Activity suspended it again. This is a bug in React.");
          }
        }
        bubbleProperties(workInProgress);
        return null;
      }
    case SuspenseComponent:
      {
        const nextState: null | SuspenseState = (workInProgress.memoizedState as SuspenseState | null);
        if (current === null || current.memoizedState !== null && (current.memoizedState as Record<string | symbol, unknown>).dehydrated !== null) {
          const fallthroughToNormalSuspensePath = completeDehydratedSuspenseBoundary(current, workInProgress, nextState);
          if (!fallthroughToNormalSuspensePath) {
            if (workInProgress.flags & ForceClientRender) {
              popSuspenseHandler(workInProgress);
              return workInProgress;
            } else {
              popSuspenseHandler(workInProgress);
              return null;
            }
          }
        }
        popSuspenseHandler(workInProgress);
        if ((workInProgress.flags & DidCapture) !== NoFlags) {
          workInProgress.lanes = renderLanes;
          if (enableProfilerTimer && (workInProgress.mode & ProfileMode) !== NoMode) {
            transferActualDuration(workInProgress);
          }
          return workInProgress;
        }
        const nextDidTimeout = nextState !== null;
        const prevDidTimeout = current !== null && current.memoizedState as null | SuspenseState !== null;
        if (nextDidTimeout !== prevDidTimeout) {
          if (enableTransitionTracing) {
            const offscreenFiber: Fiber = workInProgress.child as Fiber;
            offscreenFiber.flags |= Passive;
          }
          if (nextDidTimeout) {
            const offscreenFiber: Fiber = workInProgress.child as Fiber;
            offscreenFiber.flags |= Visibility;
          }
        }
        if (enableSuspenseThrottleConfig && prevDidTimeout && current !== null && (current.memoizedState as { dehydrated: unknown }).dehydrated === null && !isCurrentTreeHidden()) {
          trackSuspenseBoundaryRetry(workInProgress, nextDidTimeout);
        }
        const retryQueue: RetryQueue | null = workInProgress.updateQueue as RetryQueue | null;
        scheduleRetryEffect(workInProgress, retryQueue);
        if (enableSuspenseCallback && workInProgress.updateQueue !== null && (workInProgress.memoizedProps as { suspenseCallback: unknown }).suspenseCallback != null) {
          workInProgress.flags |= Update;
        }
        bubbleProperties(workInProgress);
        if (enableProfilerTimer) {
          if ((workInProgress.mode & ProfileMode) !== NoMode) {
            if (nextDidTimeout) {
              const primaryChildFragment = workInProgress.child;
              if (primaryChildFragment !== null) {
                workInProgress.treeBaseDuration! -= primaryChildFragment.treeBaseDuration as unknown as number;
              }
            }
          }
        }
        return null;
      }
    case HostPortal:
      popHostContainer(workInProgress);
      updateHostContainer(current, workInProgress);
      if (current === null) {
        preparePortalMount((workInProgress.stateNode as { containerInfo: Container }).containerInfo);
      }
      workInProgress.flags |= PortalStatic;
      bubbleProperties(workInProgress);
      return null;
    case ContextProvider:
      const context: ReactContext<unknown> = (workInProgress.type as ReactContext<unknown>);
      popProvider(context, workInProgress);
      bubbleProperties(workInProgress);
      return null;
    case SuspenseListComponent:
      {
        popSuspenseListContext(workInProgress);
        const renderState: null | SuspenseListRenderState = (workInProgress.memoizedState as SuspenseListRenderState | null);
        if (renderState === null) {
          bubbleProperties(workInProgress);
          return null;
        }
        if (current !== null && workInProgress.child !== null && workInProgress.child === current.child) {
          bubbleProperties(workInProgress);
          return null;
        }
        let didSuspendAlready = (workInProgress.flags & DidCapture) !== NoFlags;
        const renderedTail = renderState.rendering;
        if (renderedTail === null) {
          if (!didSuspendAlready) {
            const cannotBeSuspended = renderHasNotSuspendedYet() && (current === null || (current.flags & DidCapture) === NoFlags);
            if (!cannotBeSuspended) {
              let row = workInProgress.child;
              while (row !== null) {
                const suspended = findFirstSuspended(row);
                if (suspended !== null) {
                  didSuspendAlready = true;
                  workInProgress.flags |= DidCapture;
                  cutOffTailIfNeeded(renderState, false);
                  const retryQueue: RetryQueue | null = suspended.updateQueue as RetryQueue | null;
                  workInProgress.updateQueue = retryQueue;
                  scheduleRetryEffect(workInProgress, retryQueue);
                  workInProgress.subtreeFlags = NoFlags;
                  resetChildFibers(workInProgress, renderLanes);
                  pushSuspenseListContext(workInProgress, setShallowSuspenseListContext((suspenseStackCursor.current as number), ForceSuspenseFallback));
                  if (getIsHydrating()) {
                    pushTreeFork(workInProgress, renderState.treeForkCount);
                  }
                  return workInProgress.child;
                }
                row = row.sibling;
              }
            }
            if (renderState.tail !== null && now() > getRenderTargetTime()) {
              workInProgress.flags |= DidCapture;
              didSuspendAlready = true;
              cutOffTailIfNeeded(renderState, false);
              workInProgress.lanes = SomeRetryLane;
            }
          } else {
            cutOffTailIfNeeded(renderState, false);
          }
        } else {
          if (!didSuspendAlready) {
            const suspended = findFirstSuspended(renderedTail);
            if (suspended !== null) {
              workInProgress.flags |= DidCapture;
              didSuspendAlready = true;
              const retryQueue: RetryQueue | null = suspended.updateQueue as RetryQueue | null;
              workInProgress.updateQueue = retryQueue;
              scheduleRetryEffect(workInProgress, retryQueue);
              cutOffTailIfNeeded(renderState, true);
              if (renderState.tail === null && renderState.tailMode !== "collapsed" && renderState.tailMode !== "visible" && !renderedTail.alternate && !getIsHydrating()) {
                completeSuspenseList(workInProgress, renderState);
                return null;
              }
            } else if (now() * 2 - renderState.renderingStartTime > getRenderTargetTime() && renderLanes !== OffscreenLane) {
              workInProgress.flags |= DidCapture;
              didSuspendAlready = true;
              cutOffTailIfNeeded(renderState, false);
              workInProgress.lanes = SomeRetryLane;
            }
          }
          if (renderState.isBackwards) {
            renderedTail.sibling = workInProgress.child;
            workInProgress.child = renderedTail;
          } else {
            const previousSibling = renderState.last;
            if (previousSibling !== null) {
              previousSibling.sibling = renderedTail;
            } else {
              workInProgress.child = renderedTail;
            }
            renderState.last = renderedTail;
          }
        }
        if (renderState.tail !== null) {
          const next = renderState.tail;
          const onlyNewMounts = isOnlyNewMounts(next);
          renderState.rendering = next;
          renderState.tail = next.sibling;
          renderState.renderingStartTime = now();
          next.sibling = null;
          let suspenseContext = suspenseStackCursor.current;
          if (didSuspendAlready) {
            suspenseContext = setShallowSuspenseListContext((suspenseContext as number), ForceSuspenseFallback);
          } else {
            suspenseContext = setDefaultShallowSuspenseListContext((suspenseContext as number));
          }
          if (renderState.tailMode === "visible" || renderState.tailMode === "collapsed" || !onlyNewMounts || getIsHydrating()) {
            pushSuspenseListContext(workInProgress, suspenseContext);
          } else {
            pushSuspenseListCatch(workInProgress, suspenseContext);
          }
          if (getIsHydrating()) {
            pushTreeFork(workInProgress, renderState.treeForkCount);
          }
          return next;
        }
        completeSuspenseList(workInProgress, renderState);
        return null;
      }
    case ScopeComponent:
      {
        if (enableScopeAPI) {
          if (current === null) {
            const scopeInstance: ReactScopeInstance = createScopeInstance();
            workInProgress.stateNode = scopeInstance;
            prepareScopeUpdate(scopeInstance, workInProgress);
            if (workInProgress.ref !== null) {
              markUpdate(workInProgress);
            }
          } else {
            if (workInProgress.ref !== null) {
              markUpdate(workInProgress);
            }
          }
          bubbleProperties(workInProgress);
          return null;
        }
        break;
      }
    case OffscreenComponent:
    case LegacyHiddenComponent:
      {
        popSuspenseHandler(workInProgress);
        popHiddenContext(workInProgress);
        const nextState: OffscreenState | null = (workInProgress.memoizedState as OffscreenState | null);
        const nextIsHidden = nextState !== null;
        if (enableLegacyHidden && workInProgress.tag === LegacyHiddenComponent) {} else {
          if (current !== null) {
            const prevState: OffscreenState | null = (current.memoizedState as OffscreenState | null);
            const prevIsHidden = prevState !== null;
            if (prevIsHidden !== nextIsHidden) {
              workInProgress.flags |= Visibility;
            }
          } else {
            if (nextIsHidden) {
              workInProgress.flags |= Visibility;
            }
          }
        }
        if (!nextIsHidden) {
          bubbleProperties(workInProgress);
        } else {
          if (includesSomeLane(renderLanes, OffscreenLane as Lane) && (workInProgress.flags & DidCapture) === NoLanes) {
            bubbleProperties(workInProgress);
            if ((!enableLegacyHidden || workInProgress.tag !== LegacyHiddenComponent) && workInProgress.subtreeFlags & (Placement | Update)) {
              workInProgress.flags |= Visibility;
            }
          }
        }
        const offscreenQueue: OffscreenQueue | null = workInProgress.updateQueue as OffscreenQueue | null;
        if (offscreenQueue !== null) {
          const retryQueue = offscreenQueue.retryQueue;
          scheduleRetryEffect(workInProgress, retryQueue);
        }
        popTransition(workInProgress, current);
        return null;
      }
    case TracingMarkerComponent:
      {
        if (enableTransitionTracing) {
          const instance: TracingMarkerInstance | null = (workInProgress.stateNode as TracingMarkerInstance | null);
          if (instance !== null) {
            popMarkerInstance(workInProgress);
          }
          bubbleProperties(workInProgress);
        }
        return null;
      }
    case ViewTransitionComponent:
      {
        if (enableViewTransition) {
          workInProgress.flags |= ViewTransitionStatic;
          if (enableViewTransitionParentEnterExit) {
            const props = workInProgress.pendingProps;
            if ((props as Record<string | symbol, unknown>).parentEnter !== undefined || (props as Record<string | symbol, unknown>).parentExit !== undefined || (props as Record<string | symbol, unknown>).onParentEnter != null || (props as Record<string | symbol, unknown>).onParentExit != null || (props as Record<string | symbol, unknown>).onGestureParentEnter != null || (props as Record<string | symbol, unknown>).onGestureParentExit != null) {
              workInProgress.flags |= ViewTransitionStaticParent;
            } else {
              workInProgress.flags &= ~ViewTransitionStaticParent;
            }
          }
          bubbleProperties(workInProgress);
        }
        return null;
      }
  }
  throw new Error(`Unknown unit of work tag (${workInProgress.tag}). This error is likely caused by a bug in ` + "React. Please file an issue.");
}
export { completeWork };