import type { SuspenseProps } from "shared/ReactTypes";
import type { Fiber } from "./ReactInternalTypes";
import type { StackCursor } from "./ReactFiberStack";
import type { SuspenseState } from "./ReactFiberSuspenseComponent";
import { enableSuspenseAvoidThisFallback } from "shared/ReactFeatureFlags";
import { createCursor, push, pop } from "./ReactFiberStack";
import { pushHeldLaneStorage, pushHiddenOffscreenLaneStorage, reuseHeldLaneStorageOnStack, popHeldLaneStorage } from "./ReactFiberLaneStorage";
import { isCurrentTreeHidden } from "./ReactFiberHiddenContext";
import { OffscreenComponent } from "./ReactWorkTags";
const suspenseHandlerStackCursor: StackCursor<Fiber | null> = createCursor<Fiber | null>(null);
let shellBoundary: Fiber | null = null;
export function getShellBoundary(): Fiber | null {
  return shellBoundary;
}
export function pushPrimaryTreeSuspenseHandler(handler: Fiber): void {
  pushHeldLaneStorage(handler);
  const current = handler.alternate;
  const props: SuspenseProps = handler.pendingProps as SuspenseProps;
  push(suspenseStackCursor, setDefaultShallowSuspenseListContext(suspenseStackCursor.current ?? 0), handler);
  if (enableSuspenseAvoidThisFallback && props.unstable_avoidThisFallback === true && (current === null || isCurrentTreeHidden())) {
    if (shellBoundary === null) {
      push(suspenseHandlerStackCursor, handler, handler);
    } else {
      const handlerOnStack = suspenseHandlerStackCursor.current;
      push(suspenseHandlerStackCursor, handlerOnStack, handler);
    }
    return;
  }
  push(suspenseHandlerStackCursor, handler, handler);
  if (shellBoundary === null) {
    if (current === null || isCurrentTreeHidden()) {
      shellBoundary = handler;
    } else {
      const prevState: SuspenseState = current.memoizedState as SuspenseState;
      if (prevState !== null) {
        shellBoundary = handler;
      }
    }
  }
}
export function pushFallbackTreeSuspenseHandler(fiber: Fiber): void {
  pushHeldLaneStorage(fiber);
  reuseSuspenseHandlerOnStack(fiber);
}
export function pushDehydratedActivitySuspenseHandler(fiber: Fiber): void {
  pushHeldLaneStorage(fiber);
  push(suspenseStackCursor, suspenseStackCursor.current, fiber);
  push(suspenseHandlerStackCursor, fiber, fiber);
  if (shellBoundary === null) {
    shellBoundary = fiber;
  }
}
export function pushOffscreenSuspenseHandler(fiber: Fiber): void {
  if (fiber.tag === OffscreenComponent) {
    pushHiddenOffscreenLaneStorage(fiber);
    push(suspenseStackCursor, suspenseStackCursor.current, fiber);
    push(suspenseHandlerStackCursor, fiber, fiber);
    if (shellBoundary === null) {
      shellBoundary = fiber;
    }
  } else {
    reuseHeldLaneStorageOnStack(fiber);
    reuseSuspenseHandlerOnStack(fiber);
  }
}
export function pushVisibleOffscreenSuspenseHandler(fiber: Fiber): void {
  pushHeldLaneStorage(fiber);
  reuseSuspenseHandlerOnStack(fiber);
}
export function pushVisibleLegacyHiddenSuspenseHandler(fiber: Fiber): void {
  reuseHeldLaneStorageOnStack(fiber);
  reuseSuspenseHandlerOnStack(fiber);
}
function reuseSuspenseHandlerOnStack(fiber: Fiber) {
  push(suspenseStackCursor, suspenseStackCursor.current, fiber);
  push(suspenseHandlerStackCursor, getSuspenseHandler(), fiber);
}
export function getSuspenseHandler(): Fiber | null {
  return suspenseHandlerStackCursor.current;
}
export function popSuspenseHandler(fiber: Fiber): void {
  pop(suspenseHandlerStackCursor, fiber);
  if (shellBoundary === fiber) {
    shellBoundary = null;
  }
  pop(suspenseStackCursor, fiber);
  popHeldLaneStorage(fiber);
}
export type SuspenseContext = number;
export type SubtreeSuspenseContext = number;
export type ShallowSuspenseContext = number;
const DefaultSuspenseContext: SuspenseContext = 0;
const SubtreeSuspenseContextMask: SuspenseContext = 1;
export const ForceSuspenseFallback: ShallowSuspenseContext = 2;
export const suspenseStackCursor: StackCursor<SuspenseContext> = createCursor(DefaultSuspenseContext);
export function hasSuspenseListContext(parentContext: SuspenseContext, flag: SuspenseContext): boolean {
  return (parentContext & flag) !== 0;
}
export function setDefaultShallowSuspenseListContext(parentContext: SuspenseContext): SuspenseContext {
  return parentContext & SubtreeSuspenseContextMask;
}
export function setShallowSuspenseListContext(parentContext: SuspenseContext, shallowContext: ShallowSuspenseContext): SuspenseContext {
  return parentContext & SubtreeSuspenseContextMask | shallowContext;
}
export function pushSuspenseListContext(fiber: Fiber, newContext: SuspenseContext): void {
  pushHeldLaneStorage(fiber);
  const handlerOnStack = suspenseHandlerStackCursor.current;
  push(suspenseHandlerStackCursor, handlerOnStack, fiber);
  push(suspenseStackCursor, newContext, fiber);
}
export function pushSuspenseListCatch(fiber: Fiber, newContext: SuspenseContext): void {
  pushHeldLaneStorage(fiber);
  push(suspenseHandlerStackCursor, fiber, fiber);
  push(suspenseStackCursor, newContext, fiber);
  if (shellBoundary === null) {
    shellBoundary = fiber;
  }
}
export function popSuspenseListContext(fiber: Fiber): void {
  pop(suspenseStackCursor, fiber);
  pop(suspenseHandlerStackCursor, fiber);
  popHeldLaneStorage(fiber);
  if (shellBoundary === fiber) {
    shellBoundary = null;
  }
}