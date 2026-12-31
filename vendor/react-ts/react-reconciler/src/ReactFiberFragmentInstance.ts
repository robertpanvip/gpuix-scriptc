import type { FragmentInstanceType } from "./ReactFiberConfig";
import type { Fiber } from "./ReactInternalTypes";
import { HostRoot, HostComponent, HostSingleton, HostText, Fragment } from "./ReactWorkTags";
import { supportsSingletons, commitNewChildToFragmentInstance, deleteChildFromFragmentInstance } from "./ReactFiberConfig";
export function commitNewChildToFragmentInstances(fiber: Fiber, parentFragmentInstances: null | Array<FragmentInstanceType>): void {
  if (fiber.tag !== HostComponent && fiber.tag !== HostSingleton && fiber.tag !== HostText || fiber.alternate !== null || parentFragmentInstances === null) {
    return;
  }
  for (let i = 0; i < parentFragmentInstances.length; i++) {
    const fragmentInstance = parentFragmentInstances[i];
    commitNewChildToFragmentInstance(fiber.stateNode, fragmentInstance);
  }
}
export function commitFragmentInstanceInsertionEffects(fiber: Fiber): void {
  let parent = fiber.return;
  while (parent !== null) {
    if (isFragmentInstanceParent(parent)) {
      const fragmentInstance: FragmentInstanceType = (parent.stateNode as HostNode);
      commitNewChildToFragmentInstance(fiber.stateNode, fragmentInstance);
    }
    if (isFragmentInstanceHostBoundary(parent)) {
      return;
    }
    parent = parent.return;
  }
}
export function commitFragmentInstanceDeletionEffects(fiber: Fiber): void {
  let parent = fiber.return;
  while (parent !== null) {
    if (isFragmentInstanceParent(parent)) {
      const fragmentInstance: FragmentInstanceType = (parent.stateNode as HostNode);
      deleteChildFromFragmentInstance(fiber.stateNode, fragmentInstance);
    }
    if (isFragmentInstanceHostBoundary(parent)) {
      return;
    }
    parent = parent.return;
  }
}
export function getParentFragmentInstances(fiber: Fiber): null | Array<FragmentInstanceType> {
  let parentFragmentInstances: unknown = null;
  let parent = fiber.return;
  while (parent !== null) {
    if (isFragmentInstanceParent(parent)) {
      const fragmentInstance: FragmentInstanceType = (parent.stateNode as HostNode);
      if (parentFragmentInstances === null) {
        parentFragmentInstances = [fragmentInstance];
      } else {
        (parentFragmentInstances! as { push: (...args: Array<unknown>) => unknown }).push(fragmentInstance);
      }
    }
    if (isFragmentInstanceHostBoundary(parent)) {
      break;
    }
    parent = parent.return;
  }
  return (parentFragmentInstances as HostNode[] | null);
}
function isFragmentInstanceHostBoundary(fiber: Fiber): boolean {
  return fiber.tag === HostComponent || fiber.tag === HostRoot || (supportsSingletons ? fiber.tag === HostSingleton : false);
}
function isFragmentInstanceParent(fiber: Fiber): boolean {
  return fiber && fiber.tag === Fragment && fiber.stateNode !== null;
}