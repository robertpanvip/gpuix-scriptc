// @ts-nocheck
import type { Fiber } from "./ReactInternalTypes";
import { runWithFiberInDEV } from "./ReactCurrentFiber";
import getComponentNameFromFiber from "react-reconciler/src/getComponentNameFromFiber";
import { StrictLegacyMode } from "./ReactTypeOfMode";
type FiberArray = Array<Fiber>;
type FiberToFiberComponentsMap = Map<Fiber, FiberArray>;
const ReactStrictModeWarnings = {
  recordUnsafeLifecycleWarnings: (fiber: Fiber, instance: any): void => {},
  flushPendingUnsafeLifecycleWarnings: (): void => {},
  recordLegacyContextWarning: (fiber: Fiber, instance: any): void => {},
  flushLegacyContextWarning: (): void => {},
  discardPendingWarnings: (): void => {}
};

export default ReactStrictModeWarnings;