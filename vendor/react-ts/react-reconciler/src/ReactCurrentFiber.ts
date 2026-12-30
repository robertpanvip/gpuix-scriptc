// @ts-nocheck
import type { Fiber } from "./ReactInternalTypes";
import ReactSharedInternals from "shared/ReactSharedInternals";
import { getOwnerStackByFiberInDev } from "./ReactFiberComponentStack";
import { getComponentNameFromOwner } from "react-reconciler/src/getComponentNameFromFiber";
export let current: Fiber | null = null;
export let isRendering: boolean = false;
export function getCurrentFiberOwnerNameInDevOrNull(): string | null {
  
  return null;
}
function getCurrentFiberStackInDev(): string {
  
  return "";
}
export function runWithFiberInDEV<A0, A1, A2, A3, A4, T>(fiber: null | Fiber, callback: (arg0: A0, arg1: A1, arg2: A2, arg3: A3, arg4: A4) => T, arg0?: A0, arg1?: A1, arg2?: A2, arg3?: A3, arg4?: A4): T {
  
  throw new Error("runWithFiberInDEV should never be called in production. This is a bug in React.");
}
export function resetCurrentFiber() {
  
  current = null;
}
export function setCurrentFiber(fiber: Fiber | null) {
  
  current = fiber;
}
export function setIsRendering(rendering: boolean) {
  
}
export function getIsRendering(): void | boolean {
  
}