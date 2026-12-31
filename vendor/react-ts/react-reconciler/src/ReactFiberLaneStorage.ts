import type { Fiber, LaneStorage } from "./ReactInternalTypes";
import type { Lane, Lanes } from "./ReactFiberLane";
import type { StackCursor } from "./ReactFiberStack";
import type { OffscreenState } from "./ReactFiberOffscreenComponent";
import type { SuspenseState, SuspenseListRenderState } from "./ReactFiberSuspenseComponent";
import type { ActivityState } from "./ReactFiberActivityComponent";
import { disableClientCache, enableLegacyHidden } from "shared/ReactFeatureFlags";
import { NoLanes, RetryLanes, OffscreenLane, HydrationLanes, getLaneStorage, holdLanes, releaseLanes, pickArbitraryLaneIndex } from "./ReactFiberLane";
import { createCursor, push, pop } from "./ReactFiberStack";
import { ActivityComponent, LegacyHiddenComponent, OffscreenComponent } from "./ReactWorkTags";
import { ensureScheduleIsScheduled } from "./ReactFiberRootScheduler";
import { getWorkInProgressRootRenderLanes, getWorkInProgressRoot, peekLaneOutsideRender } from "./ReactFiberWorkLoop";
export type HeldLaneStorage = {
  readonly storage: LaneStorage;
  readonly next: HeldLaneStorage | null;
};
export { getLaneStorage, peekLaneStorage, getLanesWithStorage } from "./ReactFiberLane";
let lanesHeldByCurrentEvent: Lanes = NoLanes;
export function getOwnLaneOutsideRender(): Lane {
  const lane = peekLaneOutsideRender();
  if ((lanesHeldByCurrentEvent & lane) === NoLanes) {
    holdLanes(lane);
    lanesHeldByCurrentEvent |= lane;
    ensureScheduleIsScheduled();
  }
  return lane;
}
export function endLaneStorageEvent(): void {
  releaseLanes(lanesHeldByCurrentEvent);
  lanesHeldByCurrentEvent = NoLanes;
}
const heldStorageCursor: StackCursor<HeldLaneStorage | null> = createCursor<HeldLaneStorage | null>(null);
function joinHeldLaneStorage(held: HeldLaneStorage | null, outer: HeldLaneStorage | null): HeldLaneStorage | null {
  if (outer === null) {
    return held;
  }
  if (held === null || held === outer) {
    return outer;
  }
  const rest = joinHeldLaneStorage(held.next, outer);
  return rest === held.next ? held : {
    storage: held.storage,
    next: rest
  };
}
export function pushHeldLaneStorage(fiber: Fiber): void {
  if (disableClientCache) {
    return;
  }
  let current = fiber.alternate;
  if (current === null && fiber.tag === OffscreenComponent) {
    const parent = fiber.return;
    if (parent !== null && parent.tag === ActivityComponent && parent.memoizedState === null) {
      current = parent.alternate;
    }
  }
  const state: SuspenseState | SuspenseListRenderState | ActivityState | OffscreenState | null = current !== null ? (current.memoizedState as SuspenseState | SuspenseListRenderState | ActivityState | OffscreenState | null) : null;
  push(heldStorageCursor, joinHeldLaneStorage(state !== null ? state.laneStorage : null, heldStorageCursor.current), fiber);
}
export function pushHiddenOffscreenLaneStorage(offscreenFiber: Fiber): void {
  if (disableClientCache) {
    return;
  }
  const state: OffscreenState = offscreenFiber.memoizedState as OffscreenState;
  push(heldStorageCursor, state.laneStorage, offscreenFiber);
}
export function reuseHeldLaneStorageOnStack(fiber: Fiber): void {
  if (disableClientCache) {
    return;
  }
  push(heldStorageCursor, heldStorageCursor.current, fiber);
}
export function popHeldLaneStorage(fiber: Fiber): void {
  if (disableClientCache) {
    return;
  }
  pop(heldStorageCursor, fiber);
}
const LanesOfWaitingWork: Lanes = RetryLanes | OffscreenLane | HydrationLanes;
export function getOwnLanesInRender(): Lanes {
  const root = getWorkInProgressRoot();
  const lanes = root === null ? NoLanes : getWorkInProgressRootRenderLanes() & root.pendingLanes;
  return heldStorageCursor.current !== null ? lanes & ~LanesOfWaitingWork : lanes;
}
export function getHeldLaneStorageInRender(): HeldLaneStorage | null {
  return heldStorageCursor.current;
}
export function getLaneStorageOfPosition(): HeldLaneStorage | null {
  if (disableClientCache) {
    return null;
  }
  let list = heldStorageCursor.current;
  let remaining = getOwnLanesInRender();
  while (remaining !== NoLanes) {
    const index = pickArbitraryLaneIndex(remaining);
    remaining &= ~(1 << index);
    list = {
      storage: getLaneStorage(index),
      next: list
    };
  }
  return list;
}
export function getHiddenLaneStorage(offscreenFiber: Fiber): HeldLaneStorage | null {
  if (disableClientCache || enableLegacyHidden && offscreenFiber.tag === LegacyHiddenComponent) {
    return null;
  }
  const state: OffscreenState | null = offscreenFiber.memoizedState as OffscreenState | null;
  if (state !== null && state.laneStorage !== null) {
    return state.laneStorage;
  }
  return {
    storage: new WeakMap(),
    next: null
  };
}