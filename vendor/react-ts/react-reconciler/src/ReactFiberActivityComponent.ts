import type { ActivityInstance } from "./ReactFiberConfig";
import type { CapturedValue } from "./ReactCapturedValue";
import type { HeldLaneStorage } from "./ReactFiberLaneStorage";
import type { Lane } from "./ReactFiberLane";
import type { TreeContext } from "./ReactFiberTreeContext";
export type ActivityState = {
  dehydrated: ActivityInstance;
  treeContext: null | TreeContext;
  retryLane: Lane;
  hydrationErrors: Array<CapturedValue<unknown>> | null;
  laneStorage: HeldLaneStorage | null;
};