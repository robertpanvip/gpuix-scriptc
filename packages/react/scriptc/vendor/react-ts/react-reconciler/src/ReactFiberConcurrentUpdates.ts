import type { Fiber, FiberRoot } from "./ReactInternalTypes";
import type { UpdateQueue as HookQueue, Update as HookUpdate } from "./ReactFiberHooks";
import type { SharedQueue as ClassQueue, Update as ClassUpdate } from "./ReactFiberClassUpdateQueue";
import type { Lane, Lanes } from "./ReactFiberLane";
import type { OffscreenInstance } from "./ReactFiberOffscreenComponent";
import { warnAboutUpdateOnNotYetMountedFiberInDEV, throwIfInfiniteUpdateLoopDetected, getWorkInProgressRoot } from "./ReactFiberWorkLoop";
import { NoLane, NoLanes, mergeLanes, markHiddenUpdate } from "./ReactFiberLane";
import { NoFlags, Placement, Hydrating } from "./ReactFiberFlags";
import { HostRoot, OffscreenComponent } from "./ReactWorkTags";
import { OffscreenVisible } from "./ReactFiberOffscreenComponent";
export type ConcurrentUpdate = {
  next: ConcurrentUpdate | null;
  lane: Lane;
};
type ConcurrentQueue = {
  pending: ConcurrentUpdate | null;
};
type ConcurrentQueueEntry = {
  fiber: Fiber;
  lane: Lane;
  root: FiberRoot | null;
};
const concurrentQueues: Array<ConcurrentQueueEntry> = [];
let concurrentQueuesIndex = 0;
export function finishQueueingConcurrentUpdates(root: FiberRoot): void {
  const endIndex = concurrentQueuesIndex;
  concurrentQueuesIndex = 0;
  let i = 0;
  while (i < endIndex) {
    const entry = concurrentQueues[i];
    i++;
    const fiber: Fiber = entry.fiber;
    const lane: Lane = entry.lane;
    const updatedRoot: FiberRoot | null = entry.root;
    if (updatedRoot !== null && updatedRoot !== root) {
      concurrentQueues[concurrentQueuesIndex++] = entry;
      continue;
    }
    if (lane !== NoLane) {
      markUpdateLaneFromFiberToRoot(fiber, null, lane);
    }
  }
}
export function getConcurrentlyUpdatedLanesForRoot(root: FiberRoot): Lanes {
  let lanes = NoLanes;
  for (let i = 0; i < concurrentQueuesIndex; i++) {
    const entry = concurrentQueues[i];
    if (entry.root === null || entry.root === root) {
      lanes = mergeLanes(lanes, entry.lane);
    }
  }
  return lanes;
}
// scriptc copies an argument object when the parameter type is a wider structural
// subset of the caller's type (SharedQueue -> ConcurrentQueue), so each exported
// entry point writes `queue.pending` using its own exact parameter type.
function recordUpdateLane(fiber: Fiber, lane: Lane): void {
  concurrentQueues[concurrentQueuesIndex++] = { fiber, lane, root: null };
  fiber.lanes = mergeLanes(fiber.lanes, lane);
  const alternate = fiber.alternate;
  if (alternate !== null) {
    alternate.lanes = mergeLanes(alternate.lanes, lane);
  }
}
function recordRoot(sourceFiber: Fiber): FiberRoot | null {
  const root = getRootForUpdatedFiber(sourceFiber);
  concurrentQueues[concurrentQueuesIndex - 1].root = root;
  return root;
}
export function enqueueConcurrentHookUpdate<S, A>(fiber: Fiber, queue: HookQueue<S, A>, update: HookUpdate<S, A>, lane: Lane): FiberRoot | null {
  const pending = queue.pending;
  if (pending === null) {
    update.next = update;
  } else {
    update.next = pending.next;
    pending.next = update;
  }
  queue.pending = update;
  recordUpdateLane(fiber, lane);
  return recordRoot(fiber);
}
export function enqueueConcurrentHookUpdateAndEagerlyBailout<S, A>(fiber: Fiber, queue: HookQueue<S, A>, update: HookUpdate<S, A>): void {
  const isConcurrentlyRendering = getWorkInProgressRoot() !== null;
  if (isConcurrentlyRendering) {
    recordUpdateLane(fiber, NoLane);
  } else {
    const pending = queue.pending;
    if (pending === null) {
      update.next = update;
    } else {
      update.next = pending.next;
      pending.next = update;
    }
    queue.pending = update;
  }
}
export function enqueueConcurrentClassUpdate<State>(fiber: Fiber, queue: ClassQueue<State>, update: ClassUpdate<State>, lane: Lane): FiberRoot | null {
  const pending = queue.pending;
  if (pending === null) {
    update.next = update;
  } else {
    update.next = pending.next;
    pending.next = update;
  }
  queue.pending = update;
  recordUpdateLane(fiber, lane);
  return recordRoot(fiber);
}
export function enqueueConcurrentRenderForLane(fiber: Fiber, lane: Lane): FiberRoot | null {
  recordUpdateLane(fiber, lane);
  return recordRoot(fiber);
}
export function unsafe_markUpdateLaneFromFiberToRoot(sourceFiber: Fiber, lane: Lane): FiberRoot | null {
  const root = getRootForUpdatedFiber(sourceFiber);
  markUpdateLaneFromFiberToRoot(sourceFiber, null, lane);
  return root;
}
function markUpdateLaneFromFiberToRoot(sourceFiber: Fiber, update: ConcurrentUpdate | null, lane: Lane): null | FiberRoot {
  sourceFiber.lanes = mergeLanes(sourceFiber.lanes, lane);
  let alternate = sourceFiber.alternate;
  if (alternate !== null) {
    alternate.lanes = mergeLanes(alternate.lanes, lane);
  }
  let isHidden = false;
  let parent = sourceFiber.return;
  let node = sourceFiber;
  while (parent !== null) {
    parent.childLanes = mergeLanes(parent.childLanes, lane);
    alternate = parent.alternate;
    if (alternate !== null) {
      alternate.childLanes = mergeLanes(alternate.childLanes, lane);
    }
    if (parent.tag === OffscreenComponent) {
      const offscreenInstance: OffscreenInstance | null = parent.stateNode as OffscreenInstance | null;
      if (offscreenInstance !== null && !(offscreenInstance._visibility & OffscreenVisible)) {
        isHidden = true;
      }
    }
    node = parent;
    parent = parent.return;
  }
  if (node.tag === HostRoot) {
    const root: FiberRoot = node.stateNode as FiberRoot;
    if (isHidden && update !== null) {
      markHiddenUpdate(root, update, lane);
    }
    return root;
  }
  return null;
}
function getRootForUpdatedFiber(sourceFiber: Fiber): FiberRoot | null {
  throwIfInfiniteUpdateLoopDetected(false);
  detectUpdateOnUnmountedFiber(sourceFiber, sourceFiber);
  let node = sourceFiber;
  let parent = node.return;
  while (parent !== null) {
    detectUpdateOnUnmountedFiber(sourceFiber, node);
    node = parent;
    parent = node.return;
  }
  return node.tag === HostRoot ? node.stateNode as FiberRoot : null;
}
function detectUpdateOnUnmountedFiber(sourceFiber: Fiber, parent: Fiber) {
  
}
