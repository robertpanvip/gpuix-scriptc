import type { Fiber } from "./ReactInternalTypes";
import type { Instance, TextInstance, HydratableInstance, ActivityInstance, SuspenseInstance, Container, HostContext } from "./ReactFiberConfig";
import type { ActivityState } from "./ReactFiberActivityComponent";
import type { SuspenseState } from "./ReactFiberSuspenseComponent";
import type { TreeContext } from "./ReactFiberTreeContext";
import type { CapturedValue } from "./ReactCapturedValue";
import type { HydrationDiffNode } from "./ReactFiberHydrationDiffs";
import { HostComponent, HostSingleton, HostRoot, SuspenseComponent, ActivityComponent } from "./ReactWorkTags";
import { createCapturedValueAtFiber } from "./ReactCapturedValue";
import { createFiberFromDehydratedFragment } from "./ReactFiber";
import { shouldSetTextContent, supportsHydration, supportsSingletons, getNextHydratableSibling, getNextHydratableSiblingAfterSingleton, getFirstHydratableChild, getFirstHydratableChildWithinContainer, getFirstHydratableChildWithinActivityInstance, getFirstHydratableChildWithinSuspenseInstance, getFirstHydratableChildWithinSingleton, hydrateInstance, diffHydratedPropsForDevWarnings, describeHydratableInstanceForDevWarnings, hydrateTextInstance, diffHydratedTextForDevWarnings, hydrateActivityInstance, hydrateSuspenseInstance, getNextHydratableInstanceAfterActivityInstance, getNextHydratableInstanceAfterSuspenseInstance, shouldDeleteUnhydratedTailInstances, resolveSingletonInstance, canHydrateInstance, canHydrateTextInstance, canHydrateActivityInstance, canHydrateSuspenseInstance, canHydrateFormStateMarker, isFormStateMarkerMatching, validateHydratableInstance, validateHydratableTextInstance } from "./ReactFiberConfig";
import { OffscreenLane } from "./ReactFiberLane";
import { getLaneStorageOfPosition } from "./ReactFiberLaneStorage";
import { getSuspendedTreeContext, restoreSuspendedTreeContext } from "./ReactFiberTreeContext";
import { queueRecoverableErrors } from "./ReactFiberWorkLoop";
import { getRootHostContainer, getHostContext } from "./ReactFiberHostContext";
import { describeDiff } from "./ReactFiberHydrationDiffs";
import { runWithFiberInDEV } from "./ReactCurrentFiber";
let hydrationParentFiber: null | Fiber = null;
let nextHydratableInstance: null | HydratableInstance = null;
let isHydrating: boolean = false;
let didSuspendOrErrorDEV: boolean = false;
let hydrationDiffRootDEV: null | HydrationDiffNode = null;
let hydrationErrors: Array<CapturedValue<unknown>> | null = null;
let rootOrSingletonContext = false;
function buildHydrationDiffNode(fiber: Fiber, distanceFromLeaf: number): HydrationDiffNode {
  if (fiber.return === null) {
    if (hydrationDiffRootDEV === null) {
      hydrationDiffRootDEV = {
        fiber: fiber,
        children: [],
        serverProps: undefined,
        serverTail: [],
        distanceFromLeaf: distanceFromLeaf
      };
    } else if (hydrationDiffRootDEV.fiber !== fiber) {
      throw new Error("Saw multiple hydration diff roots in a pass. This is a bug in React.");
    } else if (hydrationDiffRootDEV.distanceFromLeaf > distanceFromLeaf) {
      hydrationDiffRootDEV.distanceFromLeaf = distanceFromLeaf;
    }
    return hydrationDiffRootDEV;
  }
  const siblings = buildHydrationDiffNode(fiber.return, distanceFromLeaf + 1).children;
  if (siblings.length > 0 && siblings[siblings.length - 1].fiber === fiber) {
    const existing = siblings[siblings.length - 1];
    if (existing.distanceFromLeaf > distanceFromLeaf) {
      existing.distanceFromLeaf = distanceFromLeaf;
    }
    return existing;
  }
  const newNode: HydrationDiffNode = {
    fiber: fiber,
    children: [],
    serverProps: undefined,
    serverTail: [],
    distanceFromLeaf: distanceFromLeaf
  };
  siblings.push(newNode);
  return newNode;
}
function warnIfHydrating() {
  
}
export function markDidThrowWhileHydratingDEV() {
  
}
function enterHydrationState(fiber: Fiber): boolean {
  if (!supportsHydration) {
    return false;
  }
  const parentInstance: Container = (fiber.stateNode as { containerInfo: Container }).containerInfo;
  nextHydratableInstance = (getFirstHydratableChildWithinContainer(parentInstance) as HydratableInstance | null);
  hydrationParentFiber = fiber;
  isHydrating = true;
  hydrationErrors = null;
  didSuspendOrErrorDEV = false;
  hydrationDiffRootDEV = null;
  rootOrSingletonContext = true;
  return true;
}
function reenterHydrationStateFromDehydratedActivityInstance(fiber: Fiber, activityInstance: ActivityInstance, treeContext: TreeContext | null): boolean {
  if (!supportsHydration) {
    return false;
  }
  nextHydratableInstance = (getFirstHydratableChildWithinActivityInstance(activityInstance) as HydratableInstance | null);
  hydrationParentFiber = fiber;
  isHydrating = true;
  hydrationErrors = null;
  didSuspendOrErrorDEV = false;
  hydrationDiffRootDEV = null;
  rootOrSingletonContext = false;
  if (treeContext !== null) {
    restoreSuspendedTreeContext(fiber, treeContext);
  }
  return true;
}
function reenterHydrationStateFromDehydratedSuspenseInstance(fiber: Fiber, suspenseInstance: SuspenseInstance, treeContext: TreeContext | null): boolean {
  if (!supportsHydration) {
    return false;
  }
  nextHydratableInstance = (getFirstHydratableChildWithinSuspenseInstance(suspenseInstance) as HydratableInstance | null);
  hydrationParentFiber = fiber;
  isHydrating = true;
  hydrationErrors = null;
  didSuspendOrErrorDEV = false;
  hydrationDiffRootDEV = null;
  rootOrSingletonContext = false;
  if (treeContext !== null) {
    restoreSuspendedTreeContext(fiber, treeContext);
  }
  return true;
}
function warnNonHydratedInstance(fiber: Fiber, rejectedCandidate: null | HydratableInstance) {
  
}
function tryHydrateInstance(fiber: Fiber, nextInstance: unknown, hostContext: HostContext) {
  const instance = canHydrateInstance(nextInstance, fiber.type, fiber.pendingProps, rootOrSingletonContext);
  if (instance !== null) {
    fiber.stateNode = instance as Instance;
    
    hydrationParentFiber = fiber;
    nextHydratableInstance = (getFirstHydratableChild(instance) as HydratableInstance | null);
    rootOrSingletonContext = false;
    return true;
  }
  return false;
}
function tryHydrateText(fiber: Fiber, nextInstance: unknown) {
  const text = fiber.pendingProps;
  const textInstance = canHydrateTextInstance(nextInstance, text, rootOrSingletonContext);
  if (textInstance !== null) {
    fiber.stateNode = textInstance as TextInstance;
    hydrationParentFiber = fiber;
    nextHydratableInstance = null;
    return true;
  }
  return false;
}
function tryHydrateActivity(fiber: Fiber, nextInstance: unknown): null | ActivityInstance {
  const activityInstance = canHydrateActivityInstance(nextInstance, rootOrSingletonContext);
  if (activityInstance !== null) {
    const activityState: ActivityState = ({
      dehydrated: activityInstance,
      treeContext: getSuspendedTreeContext(),
      retryLane: OffscreenLane,
      hydrationErrors: null,
      laneStorage: getLaneStorageOfPosition()
    } as unknown as ActivityState);
    fiber.memoizedState = activityState;
    const dehydratedFragment = createFiberFromDehydratedFragment((activityInstance as HostNode));
    dehydratedFragment.return = fiber;
    fiber.child = dehydratedFragment;
    hydrationParentFiber = fiber;
    nextHydratableInstance = null;
  }
  return (activityInstance as HostNode | null);
}
function tryHydrateSuspense(fiber: Fiber, nextInstance: unknown): null | SuspenseInstance {
  const suspenseInstance = canHydrateSuspenseInstance(nextInstance, rootOrSingletonContext);
  if (suspenseInstance !== null) {
    const suspenseState: SuspenseState = (({
      dehydrated: suspenseInstance,
      treeContext: getSuspendedTreeContext(),
      retryLane: OffscreenLane,
      hydrationErrors: null,
      laneStorage: getLaneStorageOfPosition()
    } as unknown as HostNode | null) as unknown as SuspenseState);
    fiber.memoizedState = suspenseState;
    const dehydratedFragment = createFiberFromDehydratedFragment((suspenseInstance as HostNode));
    dehydratedFragment.return = fiber;
    fiber.child = dehydratedFragment;
    hydrationParentFiber = fiber;
    nextHydratableInstance = null;
  }
  return (suspenseInstance as HostNode | null);
}
export const HydrationMismatchException: unknown = new Error("Hydration Mismatch Exception: This is not a real error, and should not leak into " + "userspace. If you're seeing this, it's likely a bug in React.");
function throwOnHydrationMismatch(fiber: Fiber, fromText: boolean = false): never {
  let diff = "";
  
  const error = new Error(`Hydration failed because the server rendered ${fromText ? "text" : "HTML"} didn't match the client. As a result this tree will be regenerated on the client. This can happen if a SSR-ed Client Component used:
` + "\n" + "- A server/client branch `if (typeof window !== 'undefined')`.\n" + "- Variable input such as `Date.now()` or `Math.random()` which changes each time it's called.\n" + "- Date formatting in a user's locale which doesn't match the server.\n" + "- External changing data without sending a snapshot of it along with the HTML.\n" + "- Invalid HTML tag nesting.\n" + "\n" + "It can also happen if the client has a browser extension installed which messes with the HTML before React loaded.\n" + "\n" + "https://react.dev/link/hydration-mismatch" + diff);
  queueHydrationError(createCapturedValueAtFiber(error, fiber));
  throw HydrationMismatchException;
}
function claimHydratableSingleton(fiber: Fiber): void {
  if (supportsSingletons) {
    if (!isHydrating) {
      return;
    }
    const currentRootContainer = getRootHostContainer();
    const currentHostContext = getHostContext();
    const instance = fiber.stateNode = resolveSingletonInstance(fiber.type, fiber.pendingProps, currentRootContainer, currentHostContext, false);
    
    hydrationParentFiber = fiber;
    rootOrSingletonContext = true;
    nextHydratableInstance = (getFirstHydratableChildWithinSingleton(fiber.type, instance, nextHydratableInstance) as HydratableInstance | null);
  }
}
function tryToClaimNextHydratableInstance(fiber: Fiber): void {
  if (!isHydrating) {
    return;
  }
  const currentHostContext = getHostContext();
  const shouldKeepWarning = validateHydratableInstance(fiber.type, fiber.pendingProps, currentHostContext);
  const nextInstance = nextHydratableInstance;
  if (!nextInstance || !tryHydrateInstance(fiber, nextInstance, currentHostContext)) {
    if (shouldKeepWarning) {
      warnNonHydratedInstance(fiber, nextInstance);
    }
    throwOnHydrationMismatch(fiber);
  }
}
function tryToClaimNextHydratableTextInstance(fiber: Fiber): void {
  if (!isHydrating) {
    return;
  }
  const text = fiber.pendingProps;
  let shouldKeepWarning = true;
  const currentHostContext = getHostContext();
  shouldKeepWarning = validateHydratableTextInstance(text, currentHostContext);
  const nextInstance = nextHydratableInstance;
  if (!nextInstance || !tryHydrateText(fiber, nextInstance)) {
    if (shouldKeepWarning) {
      warnNonHydratedInstance(fiber, nextInstance);
    }
    throwOnHydrationMismatch(fiber);
  }
}
function claimNextHydratableActivityInstance(fiber: Fiber): ActivityInstance {
  const nextInstance = nextHydratableInstance;
  const activityInstance = nextInstance ? tryHydrateActivity(fiber, nextInstance) : null;
  if (activityInstance === null) {
    warnNonHydratedInstance(fiber, nextInstance);
    throwOnHydrationMismatch(fiber);
    throw HydrationMismatchException;
  }
  return activityInstance;
}
function claimNextHydratableSuspenseInstance(fiber: Fiber): SuspenseInstance {
  const nextInstance = nextHydratableInstance;
  const suspenseInstance = nextInstance ? tryHydrateSuspense(fiber, nextInstance) : null;
  if (suspenseInstance === null) {
    warnNonHydratedInstance(fiber, nextInstance);
    throwOnHydrationMismatch(fiber);
    throw HydrationMismatchException;
  }
  return suspenseInstance;
}
export function tryToClaimNextHydratableFormMarkerInstance(fiber: Fiber): boolean {
  if (!isHydrating) {
    return false;
  }
  if (nextHydratableInstance) {
    const markerInstance = canHydrateFormStateMarker(nextHydratableInstance, rootOrSingletonContext);
    if (markerInstance) {
      nextHydratableInstance = (getNextHydratableSibling(markerInstance) as HydratableInstance | null);
      return isFormStateMarkerMatching(markerInstance);
    }
  }
  throwOnHydrationMismatch(fiber);
  return false;
}
function prepareToHydrateHostInstance(fiber: Fiber, hostContext: HostContext): void {
  if (!supportsHydration) {
    throw new Error("Expected prepareToHydrateHostInstance() to never be called. " + "This error is likely caused by a bug in React. Please file an issue.");
  }
  const instance: Instance = (fiber.stateNode as HostNode);
  const didHydrate = hydrateInstance(instance, fiber.type, fiber.memoizedProps, hostContext, fiber);
  if (!didHydrate) {
    throwOnHydrationMismatch(fiber, true);
  }
}
function prepareToHydrateHostTextInstance(fiber: Fiber): void {
  if (!supportsHydration) {
    throw new Error("Expected prepareToHydrateHostTextInstance() to never be called. " + "This error is likely caused by a bug in React. Please file an issue.");
  }
  const textInstance: TextInstance = (fiber.stateNode as HostTextNode);
  const textContent: string = (fiber.memoizedProps as string);
  const shouldWarnIfMismatchDev = !didSuspendOrErrorDEV;
  let parentProps: unknown = null;
  const returnFiber = hydrationParentFiber;
  if (returnFiber !== null) {
    switch (returnFiber.tag) {
      case HostRoot:
        {
          
          break;
        }
      case HostSingleton:
      case HostComponent:
        {
          parentProps = returnFiber.memoizedProps;
          
          break;
        }
    }
  }
  const didHydrate = hydrateTextInstance(textInstance, textContent, fiber, parentProps);
  if (!didHydrate) {
    throwOnHydrationMismatch(fiber, true);
  }
}
function prepareToHydrateHostActivityInstance(fiber: Fiber): void {
  if (!supportsHydration) {
    throw new Error("Expected prepareToHydrateHostActivityInstance() to never be called. " + "This error is likely caused by a bug in React. Please file an issue.");
  }
  const activityState: null | ActivityState = (fiber.memoizedState as ActivityState | null);
  const activityInstance: null | ActivityInstance = activityState !== null ? activityState.dehydrated : null;
  if (!activityInstance) {
    throw new Error("Expected to have a hydrated activity instance. " + "This error is likely caused by a bug in React. Please file an issue.");
  }
  hydrateActivityInstance(activityInstance, fiber);
}
function prepareToHydrateHostSuspenseInstance(fiber: Fiber): void {
  if (!supportsHydration) {
    throw new Error("Expected prepareToHydrateHostSuspenseInstance() to never be called. " + "This error is likely caused by a bug in React. Please file an issue.");
  }
  const suspenseState: null | SuspenseState = (fiber.memoizedState as SuspenseState | null);
  const suspenseInstance: null | SuspenseInstance = suspenseState !== null ? suspenseState.dehydrated : null;
  if (!suspenseInstance) {
    throw new Error("Expected to have a hydrated suspense instance. " + "This error is likely caused by a bug in React. Please file an issue.");
  }
  hydrateSuspenseInstance(suspenseInstance, fiber);
}
function skipPastDehydratedActivityInstance(fiber: Fiber): null | HydratableInstance {
  const activityState: null | ActivityState = (fiber.memoizedState as ActivityState | null);
  const activityInstance: null | ActivityInstance = activityState !== null ? activityState.dehydrated : null;
  if (!activityInstance) {
    throw new Error("Expected to have a hydrated suspense instance. " + "This error is likely caused by a bug in React. Please file an issue.");
  }
  return (getNextHydratableInstanceAfterActivityInstance(activityInstance) as HydratableInstance | null);
}
function skipPastDehydratedSuspenseInstance(fiber: Fiber): null | HydratableInstance {
  if (!supportsHydration) {
    throw new Error("Expected skipPastDehydratedSuspenseInstance() to never be called. " + "This error is likely caused by a bug in React. Please file an issue.");
  }
  const suspenseState: null | SuspenseState = (fiber.memoizedState as SuspenseState | null);
  const suspenseInstance: null | SuspenseInstance = suspenseState !== null ? suspenseState.dehydrated : null;
  if (!suspenseInstance) {
    throw new Error("Expected to have a hydrated suspense instance. " + "This error is likely caused by a bug in React. Please file an issue.");
  }
  return (getNextHydratableInstanceAfterSuspenseInstance(suspenseInstance) as HydratableInstance | null);
}
function popToNextHostParent(fiber: Fiber): void {
  hydrationParentFiber = fiber.return;
  while (hydrationParentFiber) {
    switch (hydrationParentFiber.tag) {
      case HostComponent:
      case ActivityComponent:
      case SuspenseComponent:
        rootOrSingletonContext = false;
        return;
      case HostSingleton:
      case HostRoot:
        rootOrSingletonContext = true;
        return;
      default:
        hydrationParentFiber = hydrationParentFiber.return;
    }
  }
}
function popHydrationState(fiber: Fiber): boolean {
  if (!supportsHydration) {
    return false;
  }
  if (fiber !== hydrationParentFiber) {
    return false;
  }
  if (!isHydrating) {
    popToNextHostParent(fiber);
    isHydrating = true;
    return false;
  }
  const tag = fiber.tag;
  if (supportsSingletons) {
    if (tag !== HostRoot && tag !== HostSingleton && !(tag === HostComponent && (!shouldDeleteUnhydratedTailInstances(fiber.type) || shouldSetTextContent((fiber.type as string), (fiber.memoizedProps as Props))))) {
      const nextInstance = nextHydratableInstance;
      if (nextInstance) {
        warnIfUnhydratedTailNodes(fiber);
        throwOnHydrationMismatch(fiber);
      }
    }
  } else {
    if (tag !== HostRoot && (tag !== HostComponent || shouldDeleteUnhydratedTailInstances(fiber.type) && !shouldSetTextContent((fiber.type as string), (fiber.memoizedProps as Props)))) {
      const nextInstance = nextHydratableInstance;
      if (nextInstance) {
        warnIfUnhydratedTailNodes(fiber);
        throwOnHydrationMismatch(fiber);
      }
    }
  }
  popToNextHostParent(fiber);
  if (tag === SuspenseComponent) {
    nextHydratableInstance = skipPastDehydratedSuspenseInstance(fiber);
  } else if (tag === ActivityComponent) {
    nextHydratableInstance = skipPastDehydratedActivityInstance(fiber);
  } else if (supportsSingletons && tag === HostSingleton) {
    nextHydratableInstance = (getNextHydratableSiblingAfterSingleton(fiber.type, nextHydratableInstance) as HydratableInstance | null);
  } else {
    nextHydratableInstance = ((hydrationParentFiber ? getNextHydratableSibling(fiber.stateNode) : null as HydratableInstance | null) as HydratableInstance | null);
  }
  return true;
}
function warnIfUnhydratedTailNodes(fiber: Fiber) {
  
}
function resetHydrationState(): void {
  if (!supportsHydration) {
    return;
  }
  hydrationParentFiber = null;
  nextHydratableInstance = null;
  isHydrating = false;
  didSuspendOrErrorDEV = false;
}
function popHydrationStateOnInterruptedWork(fiber: Fiber): void {
  if (!supportsHydration) {
    return;
  }
  if (fiber !== hydrationParentFiber) {
    return;
  }
  if (!isHydrating) {
    popToNextHostParent(fiber);
    isHydrating = true;
    return;
  }
  popToNextHostParent(fiber);
  if (fiber.tag === HostComponent && fiber.stateNode != null) {
    nextHydratableInstance = (fiber.stateNode as HydratableInstance | null);
  } else if (supportsSingletons && fiber.tag === HostSingleton) {
    nextHydratableInstance = (getNextHydratableSiblingAfterSingleton(fiber.type, nextHydratableInstance) as HydratableInstance | null);
  }
}
export function upgradeHydrationErrorsToRecoverable(): Array<CapturedValue<unknown>> | null {
  const queuedErrors = hydrationErrors;
  if (queuedErrors !== null) {
    queueRecoverableErrors(queuedErrors);
    hydrationErrors = null;
  }
  return queuedErrors;
}
function getIsHydrating(): boolean {
  return isHydrating;
}
export function queueHydrationError(error: CapturedValue<unknown>): void {
  if (hydrationErrors === null) {
    hydrationErrors = [error];
  } else {
    hydrationErrors.push(error);
  }
}
export function emitPendingHydrationWarnings() {
  
}
export { warnIfHydrating, enterHydrationState, getIsHydrating, reenterHydrationStateFromDehydratedActivityInstance, reenterHydrationStateFromDehydratedSuspenseInstance, resetHydrationState, popHydrationStateOnInterruptedWork, claimHydratableSingleton, tryToClaimNextHydratableInstance, tryToClaimNextHydratableTextInstance, claimNextHydratableActivityInstance, claimNextHydratableSuspenseInstance, prepareToHydrateHostInstance, prepareToHydrateHostTextInstance, prepareToHydrateHostActivityInstance, prepareToHydrateHostSuspenseInstance, popHydrationState };