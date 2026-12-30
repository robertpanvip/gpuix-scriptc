import type { Fiber } from "./ReactInternalTypes";
import type { ViewTransitionProps } from "shared/ReactTypes";
import { runWithFiberInDEV } from "./ReactCurrentFiber";
const mountedNamedViewTransitions: Map<string, Fiber> = (null as any);
const didWarnAboutName: {
  [key: string]: boolean;
} = (null as any);
export function trackNamedViewTransition(fiber: Fiber): void {
  
}
export function untrackNamedViewTransition(fiber: Fiber): void {
  
}