import type { ReactElement } from "shared/ReactElementType";
import type { ReactPortal, Thenable, ReactContext, ReactDebugInfo, ReactComponentInfo, SuspenseListRevealOrder, ReactKey, ReactOptimisticKey } from "shared/ReactTypes";
import type { Fiber } from "./ReactInternalTypes";
import type { Lanes } from "./ReactFiberLane";
import type { ThenableState } from "./ReactFiberThenable";
import getComponentNameFromFiber from "react-reconciler/src/getComponentNameFromFiber";
import { Placement, ChildDeletion, Forked, PlacementDEV } from "./ReactFiberFlags";
import { getIteratorFn, ASYNC_ITERATOR, REACT_ELEMENT_TYPE, REACT_FRAGMENT_TYPE, REACT_PORTAL_TYPE, REACT_LAZY_TYPE, REACT_CONTEXT_TYPE, REACT_LEGACY_ELEMENT_TYPE, REACT_OPTIMISTIC_KEY } from "shared/ReactSymbols";
import { HostRoot, HostText, HostPortal, Fragment, FunctionComponent } from "./ReactWorkTags";
import isArray from "shared/isArray";
import { enableAsyncIterableChildren, enableOptimisticKey } from "shared/ReactFeatureFlags";
import { createWorkInProgress, resetWorkInProgress, createFiberFromElement, createFiberFromFragment, createFiberFromText, createFiberFromPortal, createFiberFromThrow } from "./ReactFiber";
import { isCompatibleFamilyForHotReloading } from "./ReactFiberHotReloading";
import { getIsHydrating } from "./ReactFiberHydrationContext";
import { pushTreeFork } from "./ReactFiberTreeContext";
import { SuspenseException, SuspenseActionException, createThenableState, trackUsedThenable, resolveLazy } from "./ReactFiberThenable";
import { readContextDuringReconciliation } from "./ReactFiberNewContext";
import { runWithFiberInDEV } from "./ReactCurrentFiber";
type SimpleIterator = {
  next: () => { done: boolean; value: unknown };
};
let thenableState: ThenableState | null = null;
let thenableIndexCounter: number = 0;
let currentDebugInfo: null | ReactDebugInfo = null;
function pushDebugInfo(_debugInfo: null | undefined | ReactDebugInfo): null | ReactDebugInfo {
  return null;
}
function getCurrentDebugTask(): null | ConsoleTask {
  
  return null;
}
let didWarnAboutMaps;
let didWarnAboutGenerators;
let ownerHasKeyUseWarning;
let ownerHasFunctionTypeWarning;
let ownerHasSymbolTypeWarning;
let warnForMissingKey = (returnFiber: Fiber, workInProgress: Fiber, child: unknown) => {};

function validateFragmentProps(element: ReactElement, fiber: null | Fiber, returnFiber: Fiber) {
  
}
function unwrapThenable<T>(thenable: Thenable<T>): T {
  const index = thenableIndexCounter;
  thenableIndexCounter += 1;
  if (thenableState === null) {
    thenableState = createThenableState();
  }
  return trackUsedThenable(thenableState, thenable, index, null);
}
function coerceRef(workInProgress: Fiber, element: ReactElement): void {
  const refProp = (element.props as { ref: unknown }).ref;
  workInProgress.ref = (refProp !== undefined ? refProp : null) as Fiber["ref"];
}
function throwOnInvalidObjectTypeImpl(returnFiber: Fiber, newChild: unknown) {
  if ((newChild as Record<string | symbol, unknown>).$$typeof === REACT_LEGACY_ELEMENT_TYPE) {
    throw new Error("A React Element from an older version of React was rendered. " + "This is not supported. It can happen if:\n" + "- Multiple copies of the \"react\" package is used.\n" + "- A library pre-bundled an old copy of \"react\" or \"react/jsx-runtime\".\n" + "- A compiler tries to \"inline\" JSX instead of using the runtime.");
  }
  const childString = Object.prototype.toString.call(newChild);
  throw new Error(`Objects are not valid as a React child (found: ${childString === "[object Object]" ? "object with keys {" + Object.keys(newChild as object).join(", ") + "}" : childString}). ` + "If you meant to render a collection of children, use an array " + "instead.");
}
function throwOnInvalidObjectType(returnFiber: Fiber, newChild: Object) {
  const debugTask = getCurrentDebugTask();
  {
    throwOnInvalidObjectTypeImpl(returnFiber, newChild);
  }
}
function warnOnFunctionTypeImpl(returnFiber: Fiber, invalidChild: unknown) {
  
}
function warnOnFunctionType(returnFiber: Fiber, invalidChild: unknown) {
  const debugTask = getCurrentDebugTask();
  {
    warnOnFunctionTypeImpl(returnFiber, invalidChild);
  }
}
function warnOnSymbolTypeImpl(returnFiber: Fiber, invalidChild: symbol) {
  
}
function warnOnSymbolType(returnFiber: Fiber, invalidChild: symbol) {
  const debugTask = getCurrentDebugTask();
  {
    warnOnSymbolTypeImpl(returnFiber, invalidChild);
  }
}
type ChildReconciler = (returnFiber: Fiber, currentFirstChild: Fiber | null, newChild: unknown, lanes: Lanes) => Fiber | null;
function createChildReconciler(shouldTrackSideEffects: boolean): ChildReconciler {
  function deleteChild(returnFiber: Fiber, childToDelete: Fiber): void {
    if (!shouldTrackSideEffects) {
      return;
    }
    const deletions = returnFiber.deletions;
    if (deletions === null) {
      returnFiber.deletions = [childToDelete];
      returnFiber.flags |= ChildDeletion;
    } else {
      deletions.push(childToDelete);
    }
  }
  function deleteRemainingChildren(returnFiber: Fiber, currentFirstChild: Fiber | null): null {
    if (!shouldTrackSideEffects) {
      return null;
    }
    let childToDelete = currentFirstChild;
    while (childToDelete !== null) {
      deleteChild(returnFiber, childToDelete);
      childToDelete = childToDelete.sibling;
    }
    return null;
  }
  function mapRemainingChildren(currentFirstChild: Fiber): Map<string | number | ReactOptimisticKey, Fiber> {
    const existingChildren: Map<string | number | ReactOptimisticKey, Fiber> = new Map();
    let existingChild: null | Fiber = currentFirstChild;
    while (existingChild !== null) {
      if (existingChild.key === null) {
        existingChildren.set(existingChild.index, existingChild);
      } else if (enableOptimisticKey && existingChild.key === REACT_OPTIMISTIC_KEY) {
        existingChildren.set(-existingChild.index - 1, existingChild);
      } else {
        existingChildren.set(existingChild.key, existingChild);
      }
      existingChild = existingChild.sibling;
    }
    return existingChildren;
  }
  function useFiber(fiber: Fiber, pendingProps: unknown): Fiber {
    const clone = createWorkInProgress(fiber, pendingProps);
    clone.index = 0;
    clone.sibling = null;
    return clone;
  }
  function placeChild(newFiber: Fiber, lastPlacedIndex: number, newIndex: number): number {
    newFiber.index = newIndex;
    if (!shouldTrackSideEffects) {
      newFiber.flags |= Forked;
      return lastPlacedIndex;
    }
    const current = newFiber.alternate;
    if (current !== null) {
      const oldIndex = current.index;
      if (oldIndex < lastPlacedIndex) {
        newFiber.flags |= Placement;
        return lastPlacedIndex;
      } else {
        return oldIndex;
      }
    } else {
      newFiber.flags |= Placement | PlacementDEV;
      return lastPlacedIndex;
    }
  }
  function placeSingleChild(newFiber: Fiber): Fiber {
    if (shouldTrackSideEffects && newFiber.alternate === null) {
      newFiber.flags |= Placement | PlacementDEV;
    }
    return newFiber;
  }
  function updateTextNode(returnFiber: Fiber, current: Fiber | null, textContent: string, lanes: Lanes) {
    if (current === null || current.tag !== HostText) {
      const created = createFiberFromText(textContent, returnFiber.mode, lanes);
      created.return = returnFiber;
      
      return created;
    } else {
      const existing = useFiber(current, textContent);
      existing.return = returnFiber;
      
      return existing;
    }
  }
  function updateElement(returnFiber: Fiber, current: Fiber | null, element: ReactElement, lanes: Lanes): Fiber {
    const elementType = element.type;
    if (elementType === REACT_FRAGMENT_TYPE) {
      const updated = updateFragment(returnFiber, current, (element.props as { children: unknown }).children, lanes, element.key);
      coerceRef(updated, element);
      validateFragmentProps(element, updated, returnFiber);
      return updated;
    }
    if (current !== null) {
      if (current.elementType === elementType || ((false)) || typeof elementType === "object" && elementType !== null && (elementType as Record<string | symbol, unknown>).$$typeof === REACT_LAZY_TYPE && resolveLazy((elementType as LazyComponent<unknown, unknown>)) === current.type) {
        const existing = useFiber(current, element.props);
        if (enableOptimisticKey) {
          existing.key = element.key;
        }
        coerceRef(existing, element);
        existing.return = returnFiber;
        
        return existing;
      }
    }
    const created = createFiberFromElement(element, returnFiber.mode, lanes);
    coerceRef(created, element);
    created.return = returnFiber;
    
    return created;
  }
  function updatePortal(returnFiber: Fiber, current: Fiber | null, portal: ReactPortal, lanes: Lanes): Fiber {
    if (current === null || current.tag !== HostPortal || (current.stateNode as { containerInfo: Container }).containerInfo !== portal.containerInfo || (current.stateNode as { implementation: unknown }).implementation !== portal.implementation) {
      const created = createFiberFromPortal(portal, returnFiber.mode, lanes);
      created.return = returnFiber;
      
      return created;
    } else {
      const existing = useFiber(current, portal.children || []);
      if (enableOptimisticKey) {
        existing.key = portal.key;
      }
      existing.return = returnFiber;
      
      return existing;
    }
  }
  const updateFragment = (returnFiber: Fiber, current: Fiber | null, fragment: unknown, lanes: Lanes, key: ReactKey): Fiber => {
    if (current === null || current.tag !== Fragment) {
      const created = createFiberFromFragment((fragment as ReactFragment), returnFiber.mode, lanes, key);
      created.return = returnFiber;
      
      return created;
    } else {
      const existing = useFiber(current, fragment);
      if (enableOptimisticKey) {
        existing.key = key;
      }
      existing.return = returnFiber;
      
      return existing;
    }
  };
  function createChild(returnFiber: Fiber, newChild: unknown, lanes: Lanes): Fiber | null {
    if (typeof newChild === "string" && newChild !== "" || typeof newChild === "number" || typeof newChild === "bigint") {
      const created = createFiberFromText("" + newChild, returnFiber.mode, lanes);
      created.return = returnFiber;
      
      return created;
    }
    if (typeof newChild === "object" && newChild !== null) {
      switch ((newChild as Record<string | symbol, unknown>).$$typeof) {
        case REACT_ELEMENT_TYPE:
          {
            const created = createFiberFromElement((newChild as ReactElement), returnFiber.mode, lanes);
            coerceRef(created, (newChild as ReactElement));
            created.return = returnFiber;
            
            return created;
          }
        case REACT_PORTAL_TYPE:
          {
            const created = createFiberFromPortal((newChild as ReactPortal), returnFiber.mode, lanes);
            created.return = returnFiber;
            
            return created;
          }
        case REACT_LAZY_TYPE:
          {
            const prevDebugInfo = pushDebugInfo(((newChild as Record<string | symbol, unknown>)._debugInfo as ReactDebugInfo | null | undefined));
            const resolvedChild = resolveLazy(newChild as LazyComponent<unknown, unknown>);
            const created = createChild(returnFiber, resolvedChild, lanes);
            currentDebugInfo = prevDebugInfo;
            return created;
          }
      }
      if (isArray(newChild) || getIteratorFn(newChild) || enableAsyncIterableChildren && typeof (newChild as Record<string | symbol, unknown>)[ASYNC_ITERATOR] === "function") {
        const created = createFiberFromFragment((newChild as ReactFragment), returnFiber.mode, lanes, null);
        created.return = returnFiber;
        
        return created;
      }
      if (typeof (newChild as Record<string | symbol, unknown>).then === "function") {
        const thenable: Thenable<unknown> = newChild as Thenable<unknown>;
        const prevDebugInfo = pushDebugInfo(((newChild as Record<string | symbol, unknown>)._debugInfo as ReactDebugInfo | null | undefined));
        const created = createChild(returnFiber, unwrapThenable(thenable), lanes);
        currentDebugInfo = prevDebugInfo;
        return created;
      }
      if ((newChild as Record<string | symbol, unknown>).$$typeof === REACT_CONTEXT_TYPE) {
        const context: ReactContext<unknown> = newChild as ReactContext<unknown>;
        return createChild(returnFiber, readContextDuringReconciliation(returnFiber, context, lanes), lanes);
      }
      throwOnInvalidObjectType(returnFiber, newChild);
    }
    
    return null;
  }
  function updateSlot(returnFiber: Fiber, oldFiber: Fiber | null, newChild: unknown, lanes: Lanes): Fiber | null {
    const key = oldFiber !== null ? oldFiber.key : null;
    if (typeof newChild === "string" && newChild !== "" || typeof newChild === "number" || typeof newChild === "bigint") {
      if (key !== null) {
        return null;
      }
      return updateTextNode(returnFiber, oldFiber, "" + newChild, lanes);
    }
    if (typeof newChild === "object" && newChild !== null) {
      switch ((newChild as Record<string | symbol, unknown>).$$typeof) {
        case REACT_ELEMENT_TYPE:
          {
            if ((newChild as Record<string | symbol, unknown>).key === key) {
              const prevDebugInfo = pushDebugInfo(((newChild as Record<string | symbol, unknown>)._debugInfo as ReactDebugInfo | null | undefined));
              const updated = updateElement(returnFiber, oldFiber, (newChild as ReactElement), lanes);
              currentDebugInfo = prevDebugInfo;
              return updated;
            } else {
              return null;
            }
          }
        case REACT_PORTAL_TYPE:
          {
            if ((newChild as Record<string | symbol, unknown>).key === key) {
              return updatePortal(returnFiber, oldFiber, (newChild as ReactPortal), lanes);
            } else {
              return null;
            }
          }
        case REACT_LAZY_TYPE:
          {
            const prevDebugInfo = pushDebugInfo(((newChild as Record<string | symbol, unknown>)._debugInfo as ReactDebugInfo | null | undefined));
            const resolvedChild = resolveLazy(newChild as LazyComponent<unknown, unknown>);
            const updated = updateSlot(returnFiber, oldFiber, resolvedChild, lanes);
            currentDebugInfo = prevDebugInfo;
            return updated;
          }
      }
      if (isArray(newChild) || getIteratorFn(newChild) || enableAsyncIterableChildren && typeof (newChild as Record<string | symbol, unknown>)[ASYNC_ITERATOR] === "function") {
        if (key !== null) {
          return null;
        }
        const prevDebugInfo = pushDebugInfo(((newChild as Record<string | symbol, unknown>)._debugInfo as ReactDebugInfo | null | undefined));
        const updated = updateFragment(returnFiber, oldFiber, newChild, lanes, null);
        currentDebugInfo = prevDebugInfo;
        return updated;
      }
      if (typeof (newChild as Record<string | symbol, unknown>).then === "function") {
        const thenable: Thenable<unknown> = newChild as Thenable<unknown>;
        const prevDebugInfo = pushDebugInfo(((thenable as { _debugInfo: unknown })._debugInfo as ReactDebugInfo | null | undefined));
        const updated = updateSlot(returnFiber, oldFiber, unwrapThenable(thenable), lanes);
        currentDebugInfo = prevDebugInfo;
        return updated;
      }
      if ((newChild as Record<string | symbol, unknown>).$$typeof === REACT_CONTEXT_TYPE) {
        const context: ReactContext<unknown> = newChild as ReactContext<unknown>;
        return updateSlot(returnFiber, oldFiber, readContextDuringReconciliation(returnFiber, context, lanes), lanes);
      }
      throwOnInvalidObjectType(returnFiber, newChild);
    }
    
    return null;
  }
  function updateFromMap(existingChildren: Map<string | number | ReactOptimisticKey, Fiber>, returnFiber: Fiber, newIdx: number, newChild: unknown, lanes: Lanes): Fiber | null {
    if (typeof newChild === "string" && newChild !== "" || typeof newChild === "number" || typeof newChild === "bigint") {
      const matchedFiber = existingChildren.get(newIdx) || null;
      return updateTextNode(returnFiber, matchedFiber, "" + newChild, lanes);
    }
    if (typeof newChild === "object" && newChild !== null) {
      switch ((newChild as Record<string | symbol, unknown>).$$typeof) {
        case REACT_ELEMENT_TYPE:
          {
            let matchedFiber: Fiber | null = existingChildren.get((newChild as Record<string | symbol, unknown>).key === null ? newIdx : (newChild as Record<string | symbol, unknown>).key) || null;
            if (matchedFiber === null && enableOptimisticKey) {
              matchedFiber = existingChildren.get(-newIdx - 1) || null;
            }
            const prevDebugInfo = pushDebugInfo(((newChild as Record<string | symbol, unknown>)._debugInfo as ReactDebugInfo | null | undefined));
            const updated = updateElement(returnFiber, matchedFiber, (newChild as ReactElement), lanes);
            currentDebugInfo = prevDebugInfo;
            return updated;
          }
        case REACT_PORTAL_TYPE:
          {
            let matchedFiber: Fiber | null = existingChildren.get((newChild as Record<string | symbol, unknown>).key === null ? newIdx : (newChild as Record<string | symbol, unknown>).key) || null;
            if (matchedFiber === null && enableOptimisticKey) {
              matchedFiber = existingChildren.get(-newIdx - 1) || null;
            }
            return updatePortal(returnFiber, matchedFiber, (newChild as ReactPortal), lanes);
          }
        case REACT_LAZY_TYPE:
          {
            const prevDebugInfo = pushDebugInfo(((newChild as Record<string | symbol, unknown>)._debugInfo as ReactDebugInfo | null | undefined));
            const resolvedChild = resolveLazy(newChild as LazyComponent<unknown, unknown>);
            const updated = updateFromMap(existingChildren, returnFiber, newIdx, resolvedChild, lanes);
            currentDebugInfo = prevDebugInfo;
            return updated;
          }
      }
      if (isArray(newChild) || getIteratorFn(newChild) || enableAsyncIterableChildren && typeof (newChild as Record<string | symbol, unknown>)[ASYNC_ITERATOR] === "function") {
        const matchedFiber = existingChildren.get(newIdx) || null;
        const prevDebugInfo = pushDebugInfo(((newChild as Record<string | symbol, unknown>)._debugInfo as ReactDebugInfo | null | undefined));
        const updated = updateFragment(returnFiber, matchedFiber, newChild, lanes, null);
        currentDebugInfo = prevDebugInfo;
        return updated;
      }
      if (typeof (newChild as Record<string | symbol, unknown>).then === "function") {
        const thenable: Thenable<unknown> = newChild as Thenable<unknown>;
        const prevDebugInfo = pushDebugInfo(((thenable as { _debugInfo: unknown })._debugInfo as ReactDebugInfo | null | undefined));
        const updated = updateFromMap(existingChildren, returnFiber, newIdx, unwrapThenable(thenable), lanes);
        currentDebugInfo = prevDebugInfo;
        return updated;
      }
      if ((newChild as Record<string | symbol, unknown>).$$typeof === REACT_CONTEXT_TYPE) {
        const context: ReactContext<unknown> = newChild as ReactContext<unknown>;
        return updateFromMap(existingChildren, returnFiber, newIdx, readContextDuringReconciliation(returnFiber, context, lanes), lanes);
      }
      throwOnInvalidObjectType(returnFiber, newChild);
    }
    
    return null;
  }
  function warnOnInvalidKey(returnFiber: Fiber, workInProgress: Fiber, child: unknown, knownKeys: Set<string> | null): Set<string> | null {
    
    return knownKeys;
  }
  function reconcileChildrenArray(returnFiber: Fiber, currentFirstChild: Fiber | null, newChildren: Array<unknown>, lanes: Lanes): Fiber | null {
    let knownKeys: Set<string> | null = null;
    let resultingFirstChild: Fiber | null = null;
    let previousNewFiber: Fiber | null = null;
    let oldFiber = currentFirstChild;
    let lastPlacedIndex = 0;
    let newIdx = 0;
    let nextOldFiber: Fiber | null = null;
    for (; oldFiber !== null && newIdx < newChildren.length; newIdx++) {
      if (oldFiber.index > newIdx) {
        nextOldFiber = oldFiber;
        oldFiber = null;
      } else {
        nextOldFiber = oldFiber.sibling;
      }
      const newFiber = updateSlot(returnFiber, oldFiber, newChildren[newIdx], lanes);
      if (newFiber === null) {
        if (oldFiber === null) {
          oldFiber = nextOldFiber;
        }
        break;
      }
      
      if (shouldTrackSideEffects) {
        if (oldFiber && newFiber.alternate === null) {
          deleteChild(returnFiber, oldFiber);
        }
      }
      lastPlacedIndex = placeChild(newFiber, lastPlacedIndex, newIdx);
      if (previousNewFiber === null) {
        resultingFirstChild = newFiber;
      } else {
        previousNewFiber.sibling = newFiber;
      }
      previousNewFiber = newFiber;
      oldFiber = nextOldFiber;
    }
    if (newIdx === newChildren.length) {
      deleteRemainingChildren(returnFiber, oldFiber);
      if (getIsHydrating()) {
        const numberOfForks = newIdx;
        pushTreeFork(returnFiber, numberOfForks);
      }
      return resultingFirstChild;
    }
    if (oldFiber === null) {
      for (; newIdx < newChildren.length; newIdx++) {
        const newFiber = createChild(returnFiber, newChildren[newIdx], lanes);
        if (newFiber === null) {
          continue;
        }
        
        lastPlacedIndex = placeChild(newFiber, lastPlacedIndex, newIdx);
        if (previousNewFiber === null) {
          resultingFirstChild = newFiber;
        } else {
          previousNewFiber.sibling = newFiber;
        }
        previousNewFiber = newFiber;
      }
      if (getIsHydrating()) {
        const numberOfForks = newIdx;
        pushTreeFork(returnFiber, numberOfForks);
      }
      return resultingFirstChild;
    }
    const existingChildren = mapRemainingChildren(oldFiber);
    for (; newIdx < newChildren.length; newIdx++) {
      const newFiber = updateFromMap(existingChildren, returnFiber, newIdx, newChildren[newIdx], lanes);
      if (newFiber !== null) {
        
        if (shouldTrackSideEffects) {
          const currentFiber = newFiber.alternate;
          if (currentFiber !== null) {
            if (enableOptimisticKey && currentFiber.key === REACT_OPTIMISTIC_KEY) {
              existingChildren.delete(-newIdx - 1);
            } else {
              existingChildren.delete(currentFiber.key === null ? newIdx : currentFiber.key);
            }
          }
        }
        lastPlacedIndex = placeChild(newFiber, lastPlacedIndex, newIdx);
        if (previousNewFiber === null) {
          resultingFirstChild = newFiber;
        } else {
          previousNewFiber.sibling = newFiber;
        }
        previousNewFiber = newFiber;
      }
    }
    if (shouldTrackSideEffects) {
      existingChildren.forEach(child => deleteChild(returnFiber, child));
    }
    if (getIsHydrating()) {
      const numberOfForks = newIdx;
      pushTreeFork(returnFiber, numberOfForks);
    }
    return resultingFirstChild;
  }
  function reconcileChildrenIteratable(returnFiber: Fiber, currentFirstChild: Fiber | null, newChildrenIterable: unknown, lanes: Lanes): Fiber | null {
    const iteratorFn = getIteratorFn(newChildrenIterable);
    if (typeof iteratorFn !== "function") {
      throw new Error("An object is not an iterable. This error is likely caused by a bug in " + "React. Please file an issue.");
    }
    const newChildren = iteratorFn(newChildrenIterable);
    
    return reconcileChildrenIterator(returnFiber, currentFirstChild, (newChildren as SimpleIterator | null | undefined), lanes);
  }
  function reconcileChildrenAsyncIteratable(returnFiber: Fiber, currentFirstChild: Fiber | null, newChildrenIterable: AsyncIterable<unknown>, lanes: Lanes): Fiber | null {
    const newChildren = ((newChildrenIterable as unknown as Record<string | symbol, unknown>)[ASYNC_ITERATOR] as () => unknown)();
    
    if (newChildren == null) {
      throw new Error("An iterable object provided no iterator.");
    }
    const iterator: SimpleIterator = {
      next(): { done: boolean; value: unknown } {
        return unwrapThenable((newChildren as { next: () => Thenable<{ done: boolean; value: unknown }> }).next());
      }
    };
    return reconcileChildrenIterator(returnFiber, currentFirstChild, iterator, lanes);
  }
  function reconcileChildrenIterator(returnFiber: Fiber, currentFirstChild: Fiber | null, newChildren: SimpleIterator | null | undefined, lanes: Lanes): Fiber | null {
    if (newChildren == null) {
      throw new Error("An iterable object provided no iterator.");
    }
    let resultingFirstChild: Fiber | null = null;
    let previousNewFiber: Fiber | null = null;
    let oldFiber = currentFirstChild;
    let lastPlacedIndex = 0;
    let newIdx = 0;
    let nextOldFiber: Fiber | null = null;
    let knownKeys: Set<string> | null = null;
    let step = newChildren.next();
    for (; oldFiber !== null && !step.done; newIdx++, step = newChildren.next()) {
      if (oldFiber.index > newIdx) {
        nextOldFiber = oldFiber;
        oldFiber = null;
      } else {
        nextOldFiber = oldFiber.sibling;
      }
      const newFiber = updateSlot(returnFiber, oldFiber, step.value, lanes);
      if (newFiber === null) {
        if (oldFiber === null) {
          oldFiber = nextOldFiber;
        }
        break;
      }
      
      if (shouldTrackSideEffects) {
        if (oldFiber && newFiber.alternate === null) {
          deleteChild(returnFiber, oldFiber);
        }
      }
      lastPlacedIndex = placeChild(newFiber, lastPlacedIndex, newIdx);
      if (previousNewFiber === null) {
        resultingFirstChild = newFiber;
      } else {
        previousNewFiber.sibling = newFiber;
      }
      previousNewFiber = newFiber;
      oldFiber = nextOldFiber;
    }
    if (step.done) {
      deleteRemainingChildren(returnFiber, oldFiber);
      if (getIsHydrating()) {
        const numberOfForks = newIdx;
        pushTreeFork(returnFiber, numberOfForks);
      }
      return resultingFirstChild;
    }
    if (oldFiber === null) {
      for (; !step.done; newIdx++, step = newChildren.next()) {
        const newFiber = createChild(returnFiber, step.value, lanes);
        if (newFiber === null) {
          continue;
        }
        
        lastPlacedIndex = placeChild(newFiber, lastPlacedIndex, newIdx);
        if (previousNewFiber === null) {
          resultingFirstChild = newFiber;
        } else {
          previousNewFiber.sibling = newFiber;
        }
        previousNewFiber = newFiber;
      }
      if (getIsHydrating()) {
        const numberOfForks = newIdx;
        pushTreeFork(returnFiber, numberOfForks);
      }
      return resultingFirstChild;
    }
    const existingChildren = mapRemainingChildren(oldFiber);
    for (; !step.done; newIdx++, step = newChildren.next()) {
      const newFiber = updateFromMap(existingChildren, returnFiber, newIdx, step.value, lanes);
      if (newFiber !== null) {
        
        if (shouldTrackSideEffects) {
          const currentFiber = newFiber.alternate;
          if (currentFiber !== null) {
            if (enableOptimisticKey && currentFiber.key === REACT_OPTIMISTIC_KEY) {
              existingChildren.delete(-newIdx - 1);
            } else {
              existingChildren.delete(currentFiber.key === null ? newIdx : currentFiber.key);
            }
          }
        }
        lastPlacedIndex = placeChild(newFiber, lastPlacedIndex, newIdx);
        if (previousNewFiber === null) {
          resultingFirstChild = newFiber;
        } else {
          previousNewFiber.sibling = newFiber;
        }
        previousNewFiber = newFiber;
      }
    }
    if (shouldTrackSideEffects) {
      existingChildren.forEach(child => deleteChild(returnFiber, child));
    }
    if (getIsHydrating()) {
      const numberOfForks = newIdx;
      pushTreeFork(returnFiber, numberOfForks);
    }
    return resultingFirstChild;
  }
  function reconcileSingleTextNode(returnFiber: Fiber, currentFirstChild: Fiber | null, textContent: string, lanes: Lanes): Fiber {
    if (currentFirstChild !== null && currentFirstChild.tag === HostText) {
      deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
      const existing = useFiber(currentFirstChild, textContent);
      existing.return = returnFiber;
      return existing;
    }
    deleteRemainingChildren(returnFiber, currentFirstChild);
    const created = createFiberFromText(textContent, returnFiber.mode, lanes);
    created.return = returnFiber;
    
    return created;
  }
  function reconcileSingleElement(returnFiber: Fiber, currentFirstChild: Fiber | null, element: ReactElement, lanes: Lanes): Fiber {
    const key = element.key;
    let child = currentFirstChild;
    while (child !== null) {
      if (child.key === key || enableOptimisticKey && child.key === REACT_OPTIMISTIC_KEY) {
        const elementType = element.type;
        if (elementType === REACT_FRAGMENT_TYPE) {
          if (child.tag === Fragment) {
            deleteRemainingChildren(returnFiber, child.sibling);
            const existing = useFiber(child, (element.props as { children: unknown }).children);
            if (enableOptimisticKey) {
              existing.key = key;
            }
            coerceRef(existing, element);
            existing.return = returnFiber;
            
            validateFragmentProps(element, existing, returnFiber);
            return existing;
          }
        } else {
          if (child.elementType === elementType || ((false)) || typeof elementType === "object" && elementType !== null && (elementType as Record<string | symbol, unknown>).$$typeof === REACT_LAZY_TYPE && resolveLazy((elementType as LazyComponent<unknown, unknown>)) === child.type) {
            deleteRemainingChildren(returnFiber, child.sibling);
            const existing = useFiber(child, element.props);
            if (enableOptimisticKey) {
              existing.key = key;
            }
            coerceRef(existing, element);
            existing.return = returnFiber;
            
            return existing;
          }
        }
        deleteRemainingChildren(returnFiber, child);
        break;
      } else {
        deleteChild(returnFiber, child);
      }
      child = child.sibling;
    }
    if (element.type === REACT_FRAGMENT_TYPE) {
      const created = createFiberFromFragment((element.props as { children: ReactFragment }).children, returnFiber.mode, lanes, element.key);
      coerceRef(created, element);
      created.return = returnFiber;
      
      validateFragmentProps(element, created, returnFiber);
      return created;
    } else {
      const created = createFiberFromElement(element, returnFiber.mode, lanes);
      coerceRef(created, element);
      created.return = returnFiber;
      
      return created;
    }
  }
  function reconcileSinglePortal(returnFiber: Fiber, currentFirstChild: Fiber | null, portal: ReactPortal, lanes: Lanes): Fiber {
    const key = portal.key;
    let child = currentFirstChild;
    while (child !== null) {
      if (child.key === key || enableOptimisticKey && child.key === REACT_OPTIMISTIC_KEY) {
        if (child.tag === HostPortal && (child.stateNode as { containerInfo: Container }).containerInfo === portal.containerInfo && (child.stateNode as { implementation: unknown }).implementation === portal.implementation) {
          deleteRemainingChildren(returnFiber, child.sibling);
          const existing = useFiber(child, portal.children || []);
          if (enableOptimisticKey) {
            existing.key = key;
          }
          existing.return = returnFiber;
          return existing;
        } else {
          deleteRemainingChildren(returnFiber, child);
          break;
        }
      } else {
        deleteChild(returnFiber, child);
      }
      child = child.sibling;
    }
    const created = createFiberFromPortal(portal, returnFiber.mode, lanes);
    created.return = returnFiber;
    return created;
  }
  function reconcileChildFibersImpl(returnFiber: Fiber, currentFirstChild: Fiber | null, newChild: unknown, lanes: Lanes): Fiber | null {
    const isUnkeyedUnrefedTopLevelFragment = typeof newChild === "object" && newChild !== null && (newChild as { type: unknown }).type === REACT_FRAGMENT_TYPE && (newChild as { key: unknown }).key === null && (newChild as { props: { ref: unknown } }).props.ref === undefined;
    if (isUnkeyedUnrefedTopLevelFragment) {
      validateFragmentProps((newChild as ReactElement), null, returnFiber);
      newChild = (newChild as { props: { children: unknown } }).props.children;
    }
    if (typeof newChild === "object" && newChild !== null) {
      switch ((newChild as Record<string | symbol, unknown>).$$typeof) {
        case REACT_ELEMENT_TYPE:
          {
            const prevDebugInfo = pushDebugInfo(((newChild as Record<string | symbol, unknown>)._debugInfo as ReactDebugInfo | null | undefined));
            const firstChild = placeSingleChild(reconcileSingleElement(returnFiber, currentFirstChild, (newChild as ReactElement), lanes));
            currentDebugInfo = prevDebugInfo;
            return firstChild;
          }
        case REACT_PORTAL_TYPE:
          return placeSingleChild(reconcileSinglePortal(returnFiber, currentFirstChild, (newChild as ReactPortal), lanes));
        case REACT_LAZY_TYPE:
          {
            const prevDebugInfo = pushDebugInfo(((newChild as Record<string | symbol, unknown>)._debugInfo as ReactDebugInfo | null | undefined));
            const result = resolveLazy(newChild as LazyComponent<unknown, unknown>);
            const firstChild = reconcileChildFibersImpl(returnFiber, currentFirstChild, result, lanes);
            currentDebugInfo = prevDebugInfo;
            return firstChild;
          }
      }
      if (isArray(newChild)) {
        const firstChild = reconcileChildrenArray(returnFiber, currentFirstChild, (newChild as unknown[]), lanes);
        return firstChild;
      }
      if (getIteratorFn(newChild)) {
        const firstChild = reconcileChildrenIteratable(returnFiber, currentFirstChild, newChild, lanes);
        return firstChild;
      }
      if (enableAsyncIterableChildren && typeof (newChild as Record<string | symbol, unknown>)[ASYNC_ITERATOR] === "function") {
        const firstChild = reconcileChildrenAsyncIteratable(returnFiber, currentFirstChild, (newChild as AsyncIterable<unknown>), lanes);
        return firstChild;
      }
      if (typeof (newChild as Record<string | symbol, unknown>).then === "function") {
        const thenable: Thenable<unknown> = newChild as Thenable<unknown>;
        const prevDebugInfo = pushDebugInfo(((thenable as { _debugInfo: unknown })._debugInfo as ReactDebugInfo | null | undefined));
        const firstChild = reconcileChildFibersImpl(returnFiber, currentFirstChild, unwrapThenable(thenable), lanes);
        currentDebugInfo = prevDebugInfo;
        return firstChild;
      }
      if ((newChild as Record<string | symbol, unknown>).$$typeof === REACT_CONTEXT_TYPE) {
        const context: ReactContext<unknown> = newChild as ReactContext<unknown>;
        return reconcileChildFibersImpl(returnFiber, currentFirstChild, readContextDuringReconciliation(returnFiber, context, lanes), lanes);
      }
      throwOnInvalidObjectType(returnFiber, newChild);
    }
    if (typeof newChild === "string" && newChild !== "" || typeof newChild === "number" || typeof newChild === "bigint") {
      return placeSingleChild(reconcileSingleTextNode(returnFiber, currentFirstChild, "" + newChild, lanes));
    }
    
    return deleteRemainingChildren(returnFiber, currentFirstChild);
  }
  function reconcileChildFibers(returnFiber: Fiber, currentFirstChild: Fiber | null, newChild: unknown, lanes: Lanes): Fiber | null {
    const prevDebugInfo = currentDebugInfo;
    currentDebugInfo = null;
    try {
      thenableIndexCounter = 0;
      const firstChildFiber = reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes);
      thenableState = null;
      return firstChildFiber;
    } catch (x) {
      if (x === SuspenseException || x === SuspenseActionException) {
        throw x;
      }
      const throwFiber = createFiberFromThrow(x, returnFiber.mode, lanes);
      throwFiber.return = returnFiber;
      
      return throwFiber;
    } finally {
      currentDebugInfo = prevDebugInfo;
    }
  }
  return reconcileChildFibers;
}
export const reconcileChildFibers: ChildReconciler = createChildReconciler(true);
export const mountChildFibers: ChildReconciler = createChildReconciler(false);
export function resetChildReconcilerOnUnwind(): void {
  thenableState = null;
  thenableIndexCounter = 0;
}
export function cloneChildFibers(current: Fiber | null, workInProgress: Fiber): void {
  if (current !== null && workInProgress.child !== current.child) {
    throw new Error("Resuming work not yet implemented.");
  }
  if (workInProgress.child === null) {
    return;
  }
  let currentChild = workInProgress.child;
  let newChild = createWorkInProgress(currentChild, currentChild.pendingProps);
  workInProgress.child = newChild;
  newChild.return = workInProgress;
  while (currentChild.sibling !== null) {
    currentChild = currentChild.sibling;
    newChild = newChild.sibling = createWorkInProgress(currentChild, currentChild.pendingProps);
    newChild.return = workInProgress;
  }
  newChild.sibling = null;
}
export function resetChildFibers(workInProgress: Fiber, lanes: Lanes): void {
  let child = workInProgress.child;
  while (child !== null) {
    resetWorkInProgress(child, lanes);
    child = child.sibling;
  }
}
function validateSuspenseListNestedChild(childSlot: unknown, index: number) {
  
  return true;
}
export function validateSuspenseListChildren(children: unknown, revealOrder: SuspenseListRevealOrder) {
  
}