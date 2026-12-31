// @ts-nocheck
import type { ReactElement } from "shared/ReactElementType";
import type { Fiber, FiberRoot } from "./ReactInternalTypes";
import type { ReactNodeList } from "shared/ReactTypes";
import { flushSyncWork, scheduleUpdateOnFiber, flushPendingEffects } from "./ReactFiberWorkLoop";
import { enqueueConcurrentRenderForLane } from "./ReactFiberConcurrentUpdates";
import { updateContainerSync } from "./ReactFiberReconciler";
import { emptyContextObject } from "./ReactFiberLegacyContext";
import { SyncLane } from "./ReactFiberLane";
import { ClassComponent, FunctionComponent, ForwardRef, MemoComponent, SimpleMemoComponent } from "./ReactWorkTags";
import { REACT_FORWARD_REF_TYPE, REACT_MEMO_TYPE, REACT_LAZY_TYPE } from "shared/ReactSymbols";
export type Family = {
  current: unknown;
};
export type RefreshUpdate = {
  staleFamilies: Set<Family>;
  updatedFamilies: Set<Family>;
};
type RefreshHandler = (arg0: unknown) => Family | void;
export type SetRefreshHandler = (handler: RefreshHandler | null) => void;
export type ScheduleRefresh = (root: FiberRoot, update: RefreshUpdate) => void;
export type ScheduleRoot = (root: FiberRoot, element: ReactNodeList) => void;
let resolveFamily: RefreshHandler | null = null;
let failedBoundaries: WeakSet<Fiber> | null = null;
export const setRefreshHandler = (handler: RefreshHandler | null): void => {
  
};
export function resolveTypeForHotReloading(type: unknown): unknown {
  {
    return type;
  }
}
export function isCompatibleFamilyForHotReloading(fiber: Fiber, element: ReactElement): boolean {
  {
    return false;
  }
}
export function markFailedErrorBoundaryForHotReloading(fiber: Fiber) {
  
}
export const scheduleRefresh: ScheduleRefresh = (root: FiberRoot, update: RefreshUpdate): void => {
  
};
export const scheduleRoot: ScheduleRoot = (root: FiberRoot, element: ReactNodeList): void => {
  
};
function scheduleFibersWithFamiliesRecursively(fiber: Fiber, updatedFamilies: Set<Family>, staleFamilies: Set<Family>): void {
  
}