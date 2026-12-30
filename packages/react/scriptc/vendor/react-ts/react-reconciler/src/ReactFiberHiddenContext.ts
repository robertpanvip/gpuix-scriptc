import type { Fiber } from "./ReactInternalTypes";
import type { StackCursor } from "./ReactFiberStack";
import type { Lanes } from "./ReactFiberLane";
import { createCursor, push, pop } from "./ReactFiberStack";
import { getEntangledRenderLanes, setEntangledRenderLanes } from "./ReactFiberWorkLoop";
import { NoLanes, mergeLanes } from "./ReactFiberLane";
type HiddenContext = {
  baseLanes: number;
};
export const currentTreeHiddenStackCursor: StackCursor<HiddenContext | null> = createCursor<HiddenContext | null>(null);
export const prevEntangledRenderLanesCursor: StackCursor<Lanes> = createCursor(NoLanes);
export function pushHiddenContext(fiber: Fiber, context: HiddenContext): void {
  const prevEntangledRenderLanes = getEntangledRenderLanes();
  push(prevEntangledRenderLanesCursor, prevEntangledRenderLanes, fiber);
  push(currentTreeHiddenStackCursor, context, fiber);
  setEntangledRenderLanes(mergeLanes(prevEntangledRenderLanes, context.baseLanes));
}
export function reuseHiddenContextOnStack(fiber: Fiber): void {
  push(prevEntangledRenderLanesCursor, getEntangledRenderLanes(), fiber);
  push(currentTreeHiddenStackCursor, currentTreeHiddenStackCursor.current, fiber);
}
export function popHiddenContext(fiber: Fiber): void {
  setEntangledRenderLanes(prevEntangledRenderLanesCursor.current ?? 0);
  pop(currentTreeHiddenStackCursor, fiber);
  pop(prevEntangledRenderLanesCursor, fiber);
}
export function isCurrentTreeHidden(): boolean {
  return currentTreeHiddenStackCursor.current !== null;
}