import type { Fiber } from "./ReactInternalTypes";
import type { ReactScopeInstance, ReactContext, ReactScopeQuery } from "shared/ReactTypes";
import { getPublicInstance, getInstanceFromNode, getInstanceFromScope } from "./ReactFiberConfig";
import { isFiberSuspenseAndTimedOut } from "./ReactFiberTreeReflection";
import { HostComponent, ScopeComponent, ContextProvider } from "./ReactWorkTags";
import { enableScopeAPI } from "shared/ReactFeatureFlags";
function getSuspenseFallbackChild(fiber: Fiber): Fiber | null {
  return ((fiber.child as unknown as Fiber).sibling as unknown as Fiber).child;
}
const emptyObject = {};
function collectScopedNodes(node: Fiber, fn: ReactScopeQuery, scopedNodes: Array<unknown>): void {
  if (enableScopeAPI) {
    if (node.tag === HostComponent) {
      const {
        type,
        memoizedProps,
        stateNode
      } = node;
      const instance = getPublicInstance((stateNode as HostNode));
      if (instance !== null && fn((type as string), ((memoizedProps || emptyObject as { [key: string]: unknown; }) as { [key: string]: unknown; }), instance) === true) {
        scopedNodes.push(instance);
      }
    }
    let child = node.child;
    if (isFiberSuspenseAndTimedOut(node)) {
      child = getSuspenseFallbackChild(node);
    }
    if (child !== null) {
      collectScopedNodesFromChildren(child, fn, scopedNodes);
    }
  }
}
function collectFirstScopedNode(node: Fiber, fn: ReactScopeQuery): null | Object {
  if (enableScopeAPI) {
    if (node.tag === HostComponent) {
      const {
        type,
        memoizedProps,
        stateNode
      } = node;
      const instance = getPublicInstance((stateNode as HostNode));
      if (instance !== null && fn((type as string), (memoizedProps as { [key: string]: unknown; }), instance) === true) {
        return (instance as Object | null);
      }
    }
    let child = node.child;
    if (isFiberSuspenseAndTimedOut(node)) {
      child = getSuspenseFallbackChild(node);
    }
    if (child !== null) {
      return collectFirstScopedNodeFromChildren(child, fn);
    }
  }
  return null;
}
function collectScopedNodesFromChildren(startingChild: Fiber, fn: ReactScopeQuery, scopedNodes: Array<unknown>): void {
  let child: null | Fiber = startingChild;
  while (child !== null) {
    collectScopedNodes(child, fn, scopedNodes);
    child = child.sibling;
  }
}
function collectFirstScopedNodeFromChildren(startingChild: Fiber, fn: ReactScopeQuery): Object | null {
  let child: null | Fiber = startingChild;
  while (child !== null) {
    const scopedNode = collectFirstScopedNode(child, fn);
    if (scopedNode !== null) {
      return scopedNode;
    }
    child = child.sibling;
  }
  return null;
}
function collectNearestContextValues<T>(node: Fiber, context: ReactContext<T>, childContextValues: Array<T>): void {
  if (node.tag === ContextProvider && node.type === context) {
    const contextValue = (node.memoizedProps as { value: unknown }).value;
    childContextValues.push(contextValue as T);
  } else {
    let child = node.child;
    if (isFiberSuspenseAndTimedOut(node)) {
      child = getSuspenseFallbackChild(node);
    }
    if (child !== null) {
      collectNearestChildContextValues(child, context, childContextValues);
    }
  }
}
function collectNearestChildContextValues<T>(startingChild: Fiber | null, context: ReactContext<T>, childContextValues: Array<T>): void {
  let child = startingChild;
  while (child !== null) {
    collectNearestContextValues(child, context, childContextValues);
    child = child.sibling;
  }
}
// The official sources define these as `this`-bound functions attached to the
// scope instance. scriptc cannot lower `this` outside a class method, so each
// takes the scope instance as an explicit first parameter and
// createScopeInstance returns closures that capture it.
function doQueryAllNodes(scopeInstance: ReactScopeInstance, fn: ReactScopeQuery): null | Array<Object> {
  const currentFiber = getInstanceFromScope(scopeInstance);
  if (currentFiber === null) {
    return null;
  }
  const child = (currentFiber! as Record<string | symbol, unknown>).child;
  const scopedNodes: Array<unknown> = [];
  if (child !== null) {
    collectScopedNodesFromChildren((child as Fiber), fn, scopedNodes);
  }
  return (scopedNodes.length === 0 ? null : scopedNodes as Object[]);
}
function doQueryFirstNode(scopeInstance: ReactScopeInstance, fn: ReactScopeQuery): null | Object {
  const currentFiber = getInstanceFromScope(scopeInstance);
  if (currentFiber === null) {
    return null;
  }
  const child = (currentFiber! as Record<string | symbol, unknown>).child;
  if (child !== null) {
    return collectFirstScopedNodeFromChildren((child as Fiber), fn);
  }
  return null;
}
function scopeContainsNode(scopeInstance: ReactScopeInstance, node: Object): boolean {
  let fiber = getInstanceFromNode(node);
  while (fiber !== null) {
    if ((fiber! as Record<string | symbol, unknown>).tag === ScopeComponent && (fiber! as Record<string | symbol, unknown>).stateNode === scopeInstance) {
      return true;
    }
    fiber = (fiber! as Record<string | symbol, unknown>).return;
  }
  return false;
}
function getChildContextValues<T>(scopeInstance: ReactScopeInstance, context: ReactContext<T>): Array<T> {
  const currentFiber = getInstanceFromScope(scopeInstance);
  if (currentFiber === null) {
    return [];
  }
  const child = (currentFiber! as Record<string | symbol, unknown>).child;
  const childContextValues: Array<T> = [];
  if (child !== null) {
    collectNearestChildContextValues((child as Fiber | null), context, childContextValues);
  }
  return childContextValues;
}
export function createScopeInstance(): ReactScopeInstance {
  const scopeInstance: ReactScopeInstance = {} as ReactScopeInstance;
  scopeInstance.DO_NOT_USE_queryAllNodes = (fn: ReactScopeQuery) => doQueryAllNodes(scopeInstance, fn);
  scopeInstance.DO_NOT_USE_queryFirstNode = (fn: ReactScopeQuery) => doQueryFirstNode(scopeInstance, fn);
  scopeInstance.containsNode = (node: Object) => scopeContainsNode(scopeInstance, node);
  scopeInstance.getChildContextValues = <T,>(context: ReactContext<T>) => getChildContextValues(scopeInstance, context);
  return scopeInstance;
}