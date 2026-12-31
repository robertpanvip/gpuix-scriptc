import type { Instance, TextInstance, ActivityInstance, SuspenseInstance, Container, ChildSet, FragmentInstanceType } from "./ReactFiberConfig";
import type { Fiber, FiberRoot } from "./ReactInternalTypes";
import { HostRoot, HostComponent, HostHoistable, HostSingleton, HostText, HostPortal, DehydratedFragment } from "./ReactWorkTags";
import { ContentReset, Placement } from "./ReactFiberFlags";
import { supportsMutation, supportsResources, supportsSingletons, commitMount, commitUpdate, resetTextContent, commitTextUpdate, appendChild, appendChildToContainer, insertBefore, insertInContainerBefore, replaceContainerChildren, hideDehydratedBoundary, hideInstance, hideTextInstance, unhideDehydratedBoundary, unhideInstance, unhideTextInstance, commitHydratedInstance, commitHydratedContainer, commitHydratedActivityInstance, commitHydratedSuspenseInstance, removeChildFromContainer, removeChild, acquireSingletonInstance, releaseSingletonInstance, isSingletonScope } from "./ReactFiberConfig";
import { captureCommitPhaseError } from "./ReactFiberWorkLoop";
import { trackHostMutation } from "./ReactFiberMutationTracking";
import { runWithFiberInDEV } from "./ReactCurrentFiber";
import { commitNewChildToFragmentInstances, getParentFragmentInstances } from "./ReactFiberFragmentInstance";
export function commitHostMount(finishedWork: Fiber) {
  const type = finishedWork.type;
  const props = finishedWork.memoizedProps;
  const instance: Instance = (finishedWork.stateNode as HostNode);
  try {
    {
      commitMount(instance, (type as string), (props as Props), finishedWork);
    }
  } catch (error) {
    captureCommitPhaseError(finishedWork, finishedWork.return, error);
  }
}
export function commitHostHydratedInstance(finishedWork: Fiber) {
  const type = finishedWork.type;
  const props = finishedWork.memoizedProps;
  const instance: Instance = (finishedWork.stateNode as HostNode);
  try {
    {
      commitHydratedInstance(instance, type, props, finishedWork);
    }
  } catch (error) {
    captureCommitPhaseError(finishedWork, finishedWork.return, error);
  }
}
export function commitHostUpdate(finishedWork: Fiber, newProps: unknown, oldProps: unknown): void {
  try {
    {
      commitUpdate((finishedWork.stateNode as HostNode), (finishedWork.type as string), (oldProps as Props), (newProps as Props), finishedWork);
    }
  } catch (error) {
    captureCommitPhaseError(finishedWork, finishedWork.return, error);
  }
}
export function commitHostTextUpdate(finishedWork: Fiber, newText: string, oldText: string) {
  const textInstance: TextInstance = (finishedWork.stateNode as HostTextNode);
  try {
    {
      commitTextUpdate(textInstance, oldText, newText);
    }
    trackHostMutation();
  } catch (error) {
    captureCommitPhaseError(finishedWork, finishedWork.return, error);
  }
}
export function commitHostResetTextContent(finishedWork: Fiber) {
  const instance: Instance = (finishedWork.stateNode as HostNode);
  try {
    {
      resetTextContent(instance);
    }
    trackHostMutation();
  } catch (error) {
    captureCommitPhaseError(finishedWork, finishedWork.return, error);
  }
}
export function commitShowHideSuspenseBoundary(node: Fiber, isHidden: boolean) {
  try {
    const instance = node.stateNode;
    if (isHidden) {
      {
        hideDehydratedBoundary(instance);
      }
    } else {
      {
        unhideDehydratedBoundary(node.stateNode);
      }
    }
    trackHostMutation();
  } catch (error) {
    captureCommitPhaseError(node, node.return, error);
  }
}
export function commitShowHideHostInstance(node: Fiber, isHidden: boolean) {
  try {
    const instance = node.stateNode;
    if (isHidden) {
      {
        hideInstance((instance as HostNode));
      }
    } else {
      {
        unhideInstance((node.stateNode as HostNode), (node.memoizedProps as Props));
      }
    }
    trackHostMutation();
  } catch (error) {
    captureCommitPhaseError(node, node.return, error);
  }
}
export function commitShowHideHostTextInstance(node: Fiber, isHidden: boolean) {
  try {
    const instance = node.stateNode;
    if (isHidden) {
      {
        hideTextInstance((instance as HostTextNode));
      }
    } else {
      {
        unhideTextInstance((instance as HostTextNode), (node.memoizedProps as string));
      }
    }
    trackHostMutation();
  } catch (error) {
    captureCommitPhaseError(node, node.return, error);
  }
}
function isHostParent(fiber: Fiber): boolean {
  return fiber.tag === HostComponent || fiber.tag === HostRoot || (supportsResources ? fiber.tag === HostHoistable : false) || (supportsSingletons ? fiber.tag === HostSingleton && isSingletonScope(fiber.type) : false) || fiber.tag === HostPortal;
}
function getHostSibling(fiber: Fiber): Instance | null | undefined {
  let node: Fiber = fiber;
  siblings: while (true) {
    while (node.sibling === null) {
      if (node.return === null || isHostParent(node.return)) {
        return null;
      }
      node = node.return;
    }
    node.sibling.return = node.return;
    node = node.sibling;
    while (node.tag !== HostComponent && node.tag !== HostText && node.tag !== DehydratedFragment) {
      if (supportsSingletons && node.tag === HostSingleton && isSingletonScope(node.type)) {
        continue siblings;
      }
      if (node.flags & Placement) {
        continue siblings;
      }
      if (node.child === null || node.tag === HostPortal) {
        continue siblings;
      } else {
        node.child.return = node;
        node = node.child;
      }
    }
    if (!(node.flags & Placement)) {
      return (node.stateNode as HostNode | null | undefined);
    }
  }
}
function insertOrAppendPlacementNodeIntoContainer(node: Fiber, before: Instance | null | undefined, parent: Container, parentFragmentInstances: null | Array<FragmentInstanceType>): void {
  const {
    tag
  } = node;
  const isHost = tag === HostComponent || tag === HostText;
  if (isHost) {
    const stateNode = node.stateNode;
    if (before) {
      insertInContainerBefore(parent, (stateNode as HostNode | HostTextNode), before);
    } else {
      appendChildToContainer(parent, (stateNode as HostNode | HostTextNode));
    }
    commitNewChildToFragmentInstances(node, parentFragmentInstances);
    trackHostMutation();
    return;
  } else if (tag === HostPortal) {
    return;
  }
  if (supportsSingletons ? tag === HostSingleton : false) {
    commitNewChildToFragmentInstances(node, parentFragmentInstances);
    parentFragmentInstances = null;
    if (isSingletonScope(node.type)) {
      parent = (node.stateNode as PanContainer);
      before = null;
    }
  }
  const child = node.child;
  if (child !== null) {
    insertOrAppendPlacementNodeIntoContainer(child, before, parent, parentFragmentInstances);
    let sibling = child.sibling;
    while (sibling !== null) {
      insertOrAppendPlacementNodeIntoContainer(sibling, before, parent, parentFragmentInstances);
      sibling = sibling.sibling;
    }
  }
}
function insertOrAppendPlacementNode(node: Fiber, before: Instance | null | undefined, parent: Instance, parentFragmentInstances: null | Array<FragmentInstanceType>): void {
  const {
    tag
  } = node;
  const isHost = tag === HostComponent || tag === HostText;
  if (isHost) {
    const stateNode = node.stateNode;
    if (before) {
      insertBefore(parent, (stateNode as HostNode | HostTextNode), before);
    } else {
      appendChild(parent, (stateNode as HostNode | HostTextNode));
    }
    commitNewChildToFragmentInstances(node, parentFragmentInstances);
    trackHostMutation();
    return;
  } else if (tag === HostPortal) {
    return;
  }
  if (supportsSingletons ? tag === HostSingleton : false) {
    commitNewChildToFragmentInstances(node, parentFragmentInstances);
    parentFragmentInstances = null;
    if (isSingletonScope(node.type)) {
      parent = (node.stateNode as HostNode);
    }
  }
  const child = node.child;
  if (child !== null) {
    insertOrAppendPlacementNode(child, before, parent, parentFragmentInstances);
    let sibling = child.sibling;
    while (sibling !== null) {
      insertOrAppendPlacementNode(sibling, before, parent, parentFragmentInstances);
      sibling = sibling.sibling;
    }
  }
}
function commitPlacement(finishedWork: Fiber): void {
  let hostParentFiber;
  let parentFiber = finishedWork.return;
  while (parentFiber !== null) {
    if (isHostParent(parentFiber)) {
      hostParentFiber = parentFiber;
      break;
    }
    parentFiber = parentFiber.return;
  }
  const parentFragmentInstances = getParentFragmentInstances(finishedWork);
  if (!supportsMutation) {
    commitImmutablePlacementNodeToFragmentInstances(finishedWork, parentFragmentInstances);
    return;
  }
  if (hostParentFiber == null) {
    throw new Error("Expected to find a host parent. This error is likely caused by a bug " + "in React. Please file an issue.");
  }
  switch (hostParentFiber.tag) {
    case HostSingleton:
      {
        if (supportsSingletons) {
          const parent: Instance = (hostParentFiber.stateNode as HostNode);
          const before = getHostSibling(finishedWork);
          insertOrAppendPlacementNode(finishedWork, before, parent, parentFragmentInstances);
          break;
        }
      }
    case HostComponent:
      {
        const parent: Instance = (hostParentFiber.stateNode as HostNode);
        if (hostParentFiber.flags & ContentReset) {
          resetTextContent(parent);
          hostParentFiber.flags &= ~ContentReset;
        }
        const before = getHostSibling(finishedWork);
        insertOrAppendPlacementNode(finishedWork, before, parent, parentFragmentInstances);
        break;
      }
    case HostRoot:
    case HostPortal:
      {
        const parent: Container = (hostParentFiber.stateNode as { containerInfo: Container }).containerInfo;
        const before = getHostSibling(finishedWork);
        insertOrAppendPlacementNodeIntoContainer(finishedWork, before, parent, parentFragmentInstances);
        break;
      }
    default:
      throw new Error("Invalid host parent fiber. This error is likely caused by a bug " + "in React. Please file an issue.");
  }
}
function commitImmutablePlacementNodeToFragmentInstances(finishedWork: Fiber, parentFragmentInstances: null | Array<FragmentInstanceType>): void {
  const isHost = finishedWork.tag === HostComponent || (supportsSingletons ? finishedWork.tag === HostSingleton : false);
  if (isHost) {
    commitNewChildToFragmentInstances(finishedWork, parentFragmentInstances);
    return;
  } else if (finishedWork.tag === HostPortal) {
    return;
  }
  const child = finishedWork.child;
  if (child !== null) {
    commitImmutablePlacementNodeToFragmentInstances(child, parentFragmentInstances);
    let sibling = child.sibling;
    while (sibling !== null) {
      commitImmutablePlacementNodeToFragmentInstances(sibling, parentFragmentInstances);
      sibling = sibling.sibling;
    }
  }
}
export function commitHostPlacement(finishedWork: Fiber) {
  try {
    {
      commitPlacement(finishedWork);
    }
  } catch (error) {
    captureCommitPhaseError(finishedWork, finishedWork.return, error);
  }
}
export function commitHostRemoveChildFromContainer(deletedFiber: Fiber, nearestMountedAncestor: Fiber, parentContainer: Container, hostInstance: Instance | TextInstance) {
  try {
    {
      removeChildFromContainer(parentContainer, hostInstance);
    }
    trackHostMutation();
  } catch (error) {
    captureCommitPhaseError(deletedFiber, nearestMountedAncestor, error);
  }
}
export function commitHostRemoveChild(deletedFiber: Fiber, nearestMountedAncestor: Fiber, parentInstance: Instance, hostInstance: Instance | TextInstance) {
  try {
    {
      removeChild(parentInstance, hostInstance);
    }
    trackHostMutation();
  } catch (error) {
    captureCommitPhaseError(deletedFiber, nearestMountedAncestor, error);
  }
}
export function commitHostRootContainerChildren(root: FiberRoot, finishedWork: Fiber) {
  const containerInfo = root.containerInfo;
  const pendingChildren = root.pendingChildren;
  try {
    {
      replaceContainerChildren(containerInfo, pendingChildren);
    }
    trackHostMutation();
  } catch (error) {
    captureCommitPhaseError(finishedWork, finishedWork.return, error);
  }
}
export function commitHostPortalContainerChildren(portal: {
  containerInfo: Container;
  pendingChildren: ChildSet;
}, finishedWork: Fiber, pendingChildren: ChildSet) {
  const containerInfo = portal.containerInfo;
  try {
    {
      replaceContainerChildren(containerInfo, pendingChildren);
    }
  } catch (error) {
    captureCommitPhaseError(finishedWork, finishedWork.return, error);
  }
}
export function commitHostHydratedContainer(root: FiberRoot, finishedWork: Fiber) {
  try {
    {
      commitHydratedContainer(root.containerInfo);
    }
  } catch (error) {
    captureCommitPhaseError(finishedWork, finishedWork.return, error);
  }
}
export function commitHostHydratedActivity(activityInstance: ActivityInstance, finishedWork: Fiber) {
  try {
    {
      commitHydratedActivityInstance(activityInstance);
    }
  } catch (error) {
    captureCommitPhaseError(finishedWork, finishedWork.return, error);
  }
}
export function commitHostHydratedSuspense(suspenseInstance: SuspenseInstance, finishedWork: Fiber) {
  try {
    {
      commitHydratedSuspenseInstance(suspenseInstance);
    }
  } catch (error) {
    captureCommitPhaseError(finishedWork, finishedWork.return, error);
  }
}
export function commitHostSingletonAcquisition(finishedWork: Fiber) {
  const singleton = finishedWork.stateNode;
  const props = finishedWork.memoizedProps;
  try {
    {
      acquireSingletonInstance(finishedWork.type, props, singleton, finishedWork);
    }
  } catch (error) {
    captureCommitPhaseError(finishedWork, finishedWork.return, error);
  }
}
export function commitHostSingletonRelease(releasingWork: Fiber) {
  {
    releaseSingletonInstance(releasingWork.stateNode, releasingWork.type, releasingWork.memoizedProps);
  }
}