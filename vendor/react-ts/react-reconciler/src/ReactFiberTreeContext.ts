import type { Fiber } from "react-reconciler/src/ReactInternalTypes";
import { getIsHydrating } from "./ReactFiberHydrationContext";
import { clz32 } from "./clz32";
import { Forked, NoFlags } from "./ReactFiberFlags";
export type TreeContext = {
  id: number;
  overflow: string;
};
const forkStack: Array<any> = [];
const stackState = { forkStackIndex: 0, idStackIndex: 0 };
let treeForkProvider: Fiber | null = null;
let treeForkCount: number = 0;
const idStack: Array<any> = [];
let treeContextProvider: Fiber | null = null;
let treeContextId: number = 1;
let treeContextOverflow: string = "";
export function isForkedChild(workInProgress: Fiber): boolean {
  warnIfNotHydrating();
  return (workInProgress.flags & Forked) !== NoFlags;
}
export function getForksAtLevel(workInProgress: Fiber): number {
  warnIfNotHydrating();
  return treeForkCount;
}
export function getTreeId(): string {
  const overflow = treeContextOverflow;
  const idWithLeadingBit = treeContextId;
  const id = idWithLeadingBit & ~getLeadingBit(idWithLeadingBit);
  return id.toString(32) + overflow;
}
export function pushTreeFork(workInProgress: Fiber, totalChildren: number): void {
  warnIfNotHydrating();
  forkStack[stackState.forkStackIndex] = treeForkCount;
  stackState.forkStackIndex = stackState.forkStackIndex + 1;
  forkStack[stackState.forkStackIndex] = treeForkProvider;
  stackState.forkStackIndex = stackState.forkStackIndex + 1;
  treeForkProvider = workInProgress;
  treeForkCount = totalChildren;
}
export function pushTreeId(workInProgress: Fiber, totalChildren: number, index: number) {
  warnIfNotHydrating();
  idStack[stackState.idStackIndex] = treeContextId;
  stackState.idStackIndex = stackState.idStackIndex + 1;
  idStack[stackState.idStackIndex] = treeContextOverflow;
  stackState.idStackIndex = stackState.idStackIndex + 1;
  idStack[stackState.idStackIndex] = treeContextProvider;
  stackState.idStackIndex = stackState.idStackIndex + 1;
  treeContextProvider = workInProgress;
  const baseIdWithLeadingBit = treeContextId;
  const baseOverflow = treeContextOverflow;
  const baseLength = getBitLength(baseIdWithLeadingBit) - 1;
  const baseId = baseIdWithLeadingBit & ~(1 << baseLength);
  const slot = index + 1;
  const length = getBitLength(totalChildren) + baseLength;
  if (length > 30) {
    const numberOfOverflowBits = baseLength - baseLength % 5;
    const newOverflowBits = (1 << numberOfOverflowBits) - 1;
    const newOverflow = (baseId & newOverflowBits).toString(32).padStart(numberOfOverflowBits / 5, "0");
    const restOfBaseId = baseId >> numberOfOverflowBits;
    const restOfBaseLength = baseLength - numberOfOverflowBits;
    const restOfLength = getBitLength(totalChildren) + restOfBaseLength;
    const restOfNewBits = slot << restOfBaseLength;
    const id = restOfNewBits | restOfBaseId;
    const overflow = newOverflow + baseOverflow;
    treeContextId = 1 << restOfLength | id;
    treeContextOverflow = overflow;
  } else {
    const newBits = slot << baseLength;
    const id = newBits | baseId;
    const overflow = baseOverflow;
    treeContextId = 1 << length | id;
    treeContextOverflow = overflow;
  }
}
export function pushMaterializedTreeId(workInProgress: Fiber) {
  warnIfNotHydrating();
  const returnFiber = workInProgress.return;
  if (returnFiber !== null) {
    const numberOfForks = 1;
    const slotIndex = 0;
    pushTreeFork(workInProgress, numberOfForks);
    pushTreeId(workInProgress, numberOfForks, slotIndex);
  }
}
function getBitLength(number: number): number {
  return 32 - clz32(number);
}
function getLeadingBit(id: number) {
  return 1 << getBitLength(id) - 1;
}
export function popTreeContext(workInProgress: Fiber) {
  while (workInProgress === treeForkProvider) {
    stackState.forkStackIndex = stackState.forkStackIndex - 1;
    treeForkProvider = forkStack[stackState.forkStackIndex];
    forkStack[stackState.forkStackIndex] = null;
    stackState.forkStackIndex = stackState.forkStackIndex - 1;
    treeForkCount = forkStack[stackState.forkStackIndex];
    forkStack[stackState.forkStackIndex] = null;
  }
  while (workInProgress === treeContextProvider) {
    stackState.idStackIndex = stackState.idStackIndex - 1;
    treeContextProvider = idStack[stackState.idStackIndex];
    idStack[stackState.idStackIndex] = null;
    stackState.idStackIndex = stackState.idStackIndex - 1;
    treeContextOverflow = idStack[stackState.idStackIndex];
    idStack[stackState.idStackIndex] = null;
    stackState.idStackIndex = stackState.idStackIndex - 1;
    treeContextId = idStack[stackState.idStackIndex];
    idStack[stackState.idStackIndex] = null;
  }
}
export function getSuspendedTreeContext(): TreeContext | null {
  warnIfNotHydrating();
  if (treeContextProvider !== null) {
    return {
      id: treeContextId,
      overflow: treeContextOverflow
    };
  } else {
    return null;
  }
}
export function restoreSuspendedTreeContext(workInProgress: Fiber, suspendedContext: TreeContext) {
  warnIfNotHydrating();
  idStack[stackState.idStackIndex] = treeContextId;
  stackState.idStackIndex = stackState.idStackIndex + 1;
  idStack[stackState.idStackIndex] = treeContextOverflow;
  stackState.idStackIndex = stackState.idStackIndex + 1;
  idStack[stackState.idStackIndex] = treeContextProvider;
  stackState.idStackIndex = stackState.idStackIndex + 1;
  treeContextId = suspendedContext.id;
  treeContextOverflow = suspendedContext.overflow;
  treeContextProvider = workInProgress;
}
function warnIfNotHydrating() {
  if (__DEV__) {
    if (!getIsHydrating()) {
      console.error("Expected to be hydrating. This is a bug in React. Please file " + "an issue.");
    }
  }
}