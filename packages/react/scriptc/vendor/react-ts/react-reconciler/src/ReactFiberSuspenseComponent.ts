import type { Wakeable, SuspenseListTailMode } from "shared/ReactTypes";
import type { Fiber } from "./ReactInternalTypes";
import type { HeldLaneStorage } from "./ReactFiberLaneStorage";
import type { SuspenseInstance } from "./ReactFiberConfig";
import type { Lane } from "./ReactFiberLane";
import type { TreeContext } from "./ReactFiberTreeContext";
import type { CapturedValue } from "./ReactCapturedValue";
import { SuspenseComponent, SuspenseListComponent } from "./ReactWorkTags";
import { NoFlags, DidCapture } from "./ReactFiberFlags";
import { isSuspenseInstancePending, isSuspenseInstanceFallback } from "./ReactFiberConfig";
export type SuspenseState = {
  dehydrated: null | SuspenseInstance;
  treeContext: null | TreeContext;
  retryLane: Lane;
  hydrationErrors: Array<CapturedValue<unknown>> | null;
  laneStorage: HeldLaneStorage | null;
};
export type SuspenseListRenderState = {
  laneStorage: HeldLaneStorage | null;
  isBackwards: boolean;
  rendering: null | Fiber;
  renderingStartTime: number;
  last: null | Fiber;
  tail: null | Fiber;
  tailMode: SuspenseListTailMode;
  treeForkCount: number;
};
export type RetryQueue = Set<Wakeable>;
export function findFirstSuspended(row: Fiber): null | Fiber {
  let node = row;
  while (node !== null) {
    if (node.tag === SuspenseComponent) {
      const state: SuspenseState | null = node.memoizedState as SuspenseState | null;
      if (state !== null) {
        const dehydrated: null | SuspenseInstance = state.dehydrated;
        if (dehydrated === null || isSuspenseInstancePending(dehydrated) || isSuspenseInstanceFallback(dehydrated)) {
          return node;
        }
      }
    } else if (node.tag === SuspenseListComponent && (node.memoizedProps as { revealOrder?: unknown }).revealOrder !== "independent") {
      const didSuspend = (node.flags & DidCapture) !== NoFlags;
      if (didSuspend) {
        return node;
      }
    } else if (node.child !== null) {
      node.child.return = node;
      node = node.child;
      continue;
    }
    if (node === row) {
      return null;
    }
    while (node.sibling === null) {
      if (node.return === null || node.return === row) {
        return null;
      }
      node = node.return;
    }
    node.sibling.return = node.return;
    node = node.sibling;
  }
  return null;
}