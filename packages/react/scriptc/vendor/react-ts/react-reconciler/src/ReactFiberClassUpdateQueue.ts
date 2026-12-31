import type { Fiber, FiberRoot } from "./ReactInternalTypes";
import type { Lanes, Lane } from "./ReactFiberLane";
import { NoLane, NoLanes, OffscreenLane, isSubsetOfLanes, mergeLanes, removeLanes, isTransitionLane, intersectLanes, markRootEntangled } from "./ReactFiberLane";
import { enterDisallowedContextReadInDEV, exitDisallowedContextReadInDEV } from "./ReactFiberNewContext";
import { Callback, Visibility, ShouldCapture, DidCapture } from "./ReactFiberFlags";
import getComponentNameFromFiber from "./getComponentNameFromFiber";
import { StrictLegacyMode } from "./ReactTypeOfMode";
import { markSkippedUpdateLanes, isUnsafeClassRenderPhaseUpdate, isHiddenUpdateInRender } from "./ReactFiberWorkLoop";
import { enqueueConcurrentClassUpdate, unsafe_markUpdateLaneFromFiberToRoot } from "./ReactFiberConcurrentUpdates";
import { setIsStrictModeForDevtools } from "./ReactFiberDevToolsHook";
import assign from "shared/assign";
import { peekEntangledActionLane, peekEntangledActionThenable } from "./ReactFiberAsyncAction";
export type Update<State> = {
  lane: Lane;
  tag: 0 | 1 | 2 | 3;
  payload: unknown;
  callback: (() => unknown) | null;
  next: Update<State> | null;
};
export type SharedQueue<State> = {
  pending: Update<State> | null;
  lanes: Lanes;
  hiddenCallbacks: Array<() => unknown> | null;
};
export type UpdateQueue<State> = {
  baseState: State;
  firstBaseUpdate: Update<State> | null;
  lastBaseUpdate: Update<State> | null;
  shared: SharedQueue<State>;
  callbacks: Array<() => unknown> | null;
};
export const UpdateState = 0;
export const ReplaceState = 1;
export const ForceUpdate = 2;
export const CaptureUpdate = 3;
let hasForceUpdate = false;
let didWarnUpdateInsideUpdate;
let currentlyProcessingQueue: SharedQueue<$FlowFixMe> | null | undefined;
export let resetCurrentlyProcessingQueue: () => void;

export function initializeUpdateQueue(fiber: Fiber): void {
  const shared: SharedQueue<unknown> = {
    pending: null,
    lanes: NoLanes,
    hiddenCallbacks: null
  };
  const queue: UpdateQueue<unknown> = {
    baseState: fiber.memoizedState,
    firstBaseUpdate: null,
    lastBaseUpdate: null,
    shared,
    callbacks: null
  };
  fiber.updateQueue = queue;
  fiber.updateQueueState = queue;
  fiber.updateQueueShared = shared;
}
export function cloneUpdateQueue<State>(current: Fiber, workInProgress: Fiber): void {
  const queue: UpdateQueue<State> = (workInProgress.updateQueueState as UpdateQueue<State>);
  const currentQueue: UpdateQueue<State> = (current.updateQueueState as UpdateQueue<State>);
  if (queue === currentQueue) {
    const clone: UpdateQueue<State> = {
      baseState: currentQueue.baseState,
      firstBaseUpdate: currentQueue.firstBaseUpdate,
      lastBaseUpdate: currentQueue.lastBaseUpdate,
      shared: currentQueue.shared,
      callbacks: null
    };
    workInProgress.updateQueue = clone;
    workInProgress.updateQueueState = clone;
    workInProgress.updateQueueShared = clone.shared;
  }
}
export function createUpdate(lane: Lane): Update<unknown> {
  const update: Update<unknown> = {
    lane,
    tag: UpdateState,
    payload: null,
    callback: null,
    next: null
  };
  return update;
}
export function enqueueUpdate(fiber: Fiber, update: Update<unknown>, lane: Lane): FiberRoot | null {
  const sharedQueue = fiber.updateQueueShared;
  if (sharedQueue === null) {
    return null;
  }
  
  if (isUnsafeClassRenderPhaseUpdate(fiber)) {
    const pending = sharedQueue.pending;
    if (pending === null) {
      update.next = update;
    } else {
      update.next = pending.next;
      pending.next = update;
    }
    sharedQueue.pending = update;
    return unsafe_markUpdateLaneFromFiberToRoot(fiber, lane);
  } else {
    const res = enqueueConcurrentClassUpdate(fiber, sharedQueue, update, lane);
    return res;
  }
}
export function entangleTransitions(root: FiberRoot, fiber: Fiber, lane: Lane) {
  const updateQueue = fiber.updateQueueState;
  if (updateQueue === null) {
    return;
  }
  const sharedQueue = updateQueue.shared;
  if (isTransitionLane(lane)) {
    let queueLanes = sharedQueue.lanes;
    queueLanes = intersectLanes(queueLanes, root.pendingLanes);
    const newQueueLanes = mergeLanes(queueLanes, lane);
    sharedQueue.lanes = newQueueLanes;
    markRootEntangled(root, newQueueLanes);
  }
}
export function enqueueCapturedUpdate<State>(workInProgress: Fiber, capturedUpdate: Update<State>) {
  let queue: UpdateQueue<State> = (workInProgress.updateQueueState as UpdateQueue<State>);
  const current = workInProgress.alternate;
  if (current !== null) {
    const currentQueue: UpdateQueue<State> = (current.updateQueueState as UpdateQueue<State>);
    if (queue === currentQueue) {
      let newFirst: unknown = null;
      let newLast: unknown = null;
      const firstBaseUpdate = queue.firstBaseUpdate;
      if (firstBaseUpdate !== null) {
        let update: Update<State> = firstBaseUpdate;
        do {
          const clone: Update<State> = {
            lane: update.lane,
            tag: update.tag,
            payload: update.payload,
            callback: null,
            next: null
          };
          if (newLast === null) {
            newFirst = newLast = clone;
          } else {
            (newLast! as Record<string | symbol, unknown>).next = clone;
            newLast = clone;
          }
          update = (update.next as Update<State>);
        } while (update !== null);
        if (newLast === null) {
          newFirst = newLast = capturedUpdate;
        } else {
          (newLast! as Record<string | symbol, unknown>).next = capturedUpdate;
          newLast = capturedUpdate;
        }
      } else {
        newFirst = newLast = capturedUpdate;
      }
      queue = (({
        baseState: currentQueue.baseState,
        firstBaseUpdate: newFirst,
        lastBaseUpdate: newLast,
        shared: currentQueue.shared,
        callbacks: currentQueue.callbacks
      } as unknown as Update<State> | null) as unknown as UpdateQueue<State>);
      workInProgress.updateQueue = queue;
      workInProgress.updateQueueState = queue;
      return;
    }
  }
  const lastBaseUpdate = queue.lastBaseUpdate;
  if (lastBaseUpdate === null) {
    queue.firstBaseUpdate = capturedUpdate;
  } else {
    lastBaseUpdate.next = capturedUpdate;
  }
  queue.lastBaseUpdate = capturedUpdate;
}
function getStateFromUpdate<State>(workInProgress: Fiber, queue: UpdateQueue<State>, update: Update<State>, prevState: State, nextProps: unknown, instance: unknown): unknown {
  switch (update.tag) {
    case ReplaceState:
      {
        const payload = update.payload;
        if (typeof payload === "function") {
          
          const nextState = payload.call(instance, prevState, nextProps);
          
          return nextState;
        }
        return payload;
      }
    case CaptureUpdate:
      {
        workInProgress.flags = workInProgress.flags & ~ShouldCapture | DidCapture;
      }
    case UpdateState:
      {
        const payload = update.payload;
        let partialState;
        if (typeof payload === "function") {
          
          partialState = payload.call(instance, prevState, nextProps);
          
        } else {
          partialState = payload;
        }
        if (partialState === null || partialState === undefined) {
          return prevState;
        }
        return assign({}, (prevState as object | null | undefined), partialState);
      }
    case ForceUpdate:
      {
        hasForceUpdate = true;
        return prevState;
      }
  }
  return prevState;
}
let didReadFromEntangledAsyncAction: boolean = false;
export function suspendIfUpdateReadFromEntangledAsyncAction() {
  if (didReadFromEntangledAsyncAction) {
    const entangledActionThenable = peekEntangledActionThenable();
    if (entangledActionThenable !== null) {
      throw entangledActionThenable;
    }
  }
}
export function processUpdateQueue<State>(workInProgress: Fiber, props: unknown, instance: unknown, renderLanes: Lanes): void {
  didReadFromEntangledAsyncAction = false;
  const queue: UpdateQueue<State> = (workInProgress.updateQueueState as UpdateQueue<State>);
  hasForceUpdate = false;
  
  let firstBaseUpdate = queue.firstBaseUpdate;
  let lastBaseUpdate = queue.lastBaseUpdate;
  let pendingQueue = queue.shared.pending;
  if (pendingQueue !== null) {
    queue.shared.pending = null;
    const lastPendingUpdate = pendingQueue;
    const firstPendingUpdate = lastPendingUpdate.next;
    lastPendingUpdate.next = null;
    if (lastBaseUpdate === null) {
      firstBaseUpdate = firstPendingUpdate;
    } else {
      lastBaseUpdate.next = firstPendingUpdate;
    }
    lastBaseUpdate = lastPendingUpdate;
    const current = workInProgress.alternate;
    if (current !== null) {
      const currentQueue: UpdateQueue<State> = (current.updateQueueState as UpdateQueue<State>);
      const currentLastBaseUpdate = currentQueue.lastBaseUpdate;
      if (currentLastBaseUpdate !== lastBaseUpdate) {
        if (currentLastBaseUpdate === null) {
          currentQueue.firstBaseUpdate = firstPendingUpdate;
        } else {
          currentLastBaseUpdate.next = firstPendingUpdate;
        }
        currentQueue.lastBaseUpdate = lastPendingUpdate;
      }
    }
  }
  if (firstBaseUpdate !== null) {
    let newState = queue.baseState;
    let newLanes: Lanes = NoLanes;
    let newBaseState: unknown = null;
    let newFirstBaseUpdate: unknown = null;
    let newLastBaseUpdate: null | Update<State> = null;
    let update: Update<State> | null = firstBaseUpdate;
    do {
      if (update === null) break;
      const updateLane = removeLanes(update.lane, OffscreenLane);
      const isHiddenUpdate = updateLane !== update.lane;
      const shouldSkipUpdate = isHiddenUpdate ? !isHiddenUpdateInRender(updateLane) : !isSubsetOfLanes(renderLanes, updateLane);
      if (shouldSkipUpdate) {
        const clone: Update<State> = {
          lane: updateLane,
          tag: update.tag,
          payload: update.payload,
          callback: update.callback,
          next: null
        };
        if (newLastBaseUpdate === null) {
          newFirstBaseUpdate = newLastBaseUpdate = clone;
          newBaseState = newState;
        } else {
          newLastBaseUpdate = newLastBaseUpdate.next = (clone as never);
        }
        newLanes = mergeLanes(newLanes, updateLane);
      } else {
        if (updateLane !== NoLane && updateLane === peekEntangledActionLane()) {
          didReadFromEntangledAsyncAction = true;
        }
        if (newLastBaseUpdate !== null) {
          const clone: Update<State> = {
            lane: NoLane,
            tag: update.tag,
            payload: update.payload,
            callback: null,
            next: null
          };
          newLastBaseUpdate = newLastBaseUpdate.next = (clone as never);
        }
        newState = (getStateFromUpdate(workInProgress, queue, update, newState, props, instance) as State);
        const callback = update.callback;
        if (callback !== null) {
          workInProgress.flags |= Callback;
          if (isHiddenUpdate) {
            workInProgress.flags |= Visibility;
          }
          const callbacks = queue.callbacks;
          if (callbacks === null) {
            queue.callbacks = [callback];
          } else {
            callbacks.push(callback);
          }
        }
      }
      update = update.next;
      if (update === null) {
        pendingQueue = queue.shared.pending;
        if (pendingQueue === null) {
          break;
        } else {
          const lastPendingUpdate = pendingQueue;
          const firstPendingUpdate = lastPendingUpdate.next as unknown as Update<State>;
          lastPendingUpdate.next = null;
          update = firstPendingUpdate;
          queue.lastBaseUpdate = lastPendingUpdate;
          queue.shared.pending = null;
        }
      }
    } while (true);
    if (newLastBaseUpdate === null) {
      newBaseState = newState;
    }
    queue.baseState = newBaseState as unknown as State;
    queue.firstBaseUpdate = (newFirstBaseUpdate as Update<State> | null);
    queue.lastBaseUpdate = newLastBaseUpdate;
    if (firstBaseUpdate === null) {
      queue.shared.lanes = NoLanes;
    }
    markSkippedUpdateLanes(newLanes);
    workInProgress.lanes = newLanes;
    workInProgress.memoizedState = newState;
  }
  
}
function callCallback(callback: (() => unknown) | null, context: unknown) {
  if (typeof callback !== "function") {
    throw new Error("Invalid argument passed as callback. Expected a function. Instead received: " + (callback === null ? "null" : "non-function"));
  }
  callback.call(context);
}
export function resetHasForceUpdateBeforeProcessing() {
  hasForceUpdate = false;
}
export function checkHasForceUpdateAfterProcessing(): boolean {
  return hasForceUpdate;
}
export function deferHiddenCallbacks<State>(updateQueue: UpdateQueue<State>): void {
  const newHiddenCallbacks = updateQueue.callbacks;
  if (newHiddenCallbacks !== null) {
    const existingHiddenCallbacks = updateQueue.shared.hiddenCallbacks;
    if (existingHiddenCallbacks === null) {
      updateQueue.shared.hiddenCallbacks = newHiddenCallbacks;
    } else {
      updateQueue.shared.hiddenCallbacks = existingHiddenCallbacks.concat(newHiddenCallbacks);
    }
  }
}
export function commitHiddenCallbacks<State>(updateQueue: UpdateQueue<State>, context: unknown): void {
  const hiddenCallbacks = updateQueue.shared.hiddenCallbacks;
  if (hiddenCallbacks !== null) {
    updateQueue.shared.hiddenCallbacks = null;
    for (let i = 0; i < hiddenCallbacks.length; i++) {
      const callback = hiddenCallbacks[i];
      callCallback(callback, context);
    }
  }
}
export function commitCallbacks<State>(updateQueue: UpdateQueue<State>, context: unknown): void {
  const callbacks = updateQueue.callbacks;
  if (callbacks !== null) {
    updateQueue.callbacks = null;
    for (let i = 0; i < callbacks.length; i++) {
      const callback = callbacks[i];
      callCallback(callback, context);
    }
  }
}