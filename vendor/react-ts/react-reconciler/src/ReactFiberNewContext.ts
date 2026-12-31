import type { ReactContext } from "shared/ReactTypes";
import type { Fiber, ContextDependency, Dependencies } from "./ReactInternalTypes";
import type { StackCursor } from "./ReactFiberStack";
import type { Lanes } from "./ReactFiberLane";
import type { TransitionStatus } from "./ReactFiberConfig";
import type { Hook } from "./ReactFiberHooks";
import { isPrimaryRenderer, HostTransitionContext } from "./ReactFiberConfig";
import { createCursor, push, pop } from "./ReactFiberStack";
import { ContextProvider, DehydratedFragment, SuspenseComponent } from "./ReactWorkTags";
import { NoLanes, isSubsetOfLanes, mergeLanes } from "./ReactFiberLane";
import { NoFlags, DidPropagateContext, NeedsPropagation } from "./ReactFiberFlags";
import is from "shared/objectIs";
import { getHostTransitionProvider } from "./ReactFiberHostContext";
const valueCursor: StackCursor<unknown> = createCursor<unknown>(null);
let rendererCursorDEV: StackCursor<Object | null>;

let renderer2CursorDEV: StackCursor<Object | null>;

let rendererSigil;

let currentlyRenderingFiber: Fiber | null = null;
let lastContextDependency: ContextDependency<unknown> | null = null;
let isDisallowedContextReadInDEV: boolean = false;
export function resetContextDependencies(): void {
  currentlyRenderingFiber = null;
  lastContextDependency = null;
  
}
export function enterDisallowedContextReadInDEV(): void {
  
}
export function exitDisallowedContextReadInDEV(): void {
  
}
export function pushProvider<T>(providerFiber: Fiber, context: ReactContext<T>, nextValue: T): void {
  push(valueCursor, isPrimaryRenderer ? context._currentValue : context._currentValue2, providerFiber);
  if (isPrimaryRenderer) {
    context._currentValue = nextValue;
  } else {
    context._currentValue2 = nextValue;
  }
}
export function popProvider(context: ReactContext<unknown>, providerFiber: Fiber): void {
  const currentValue = valueCursor.current;
  if (isPrimaryRenderer) {
    context._currentValue = currentValue;
  } else {
    context._currentValue2 = currentValue;
  }
  pop(valueCursor, providerFiber);
}
export function scheduleContextWorkOnParentPath(parent: Fiber | null, renderLanes: Lanes, propagationRoot: Fiber) {
  let node = parent;
  while (node !== null) {
    const alternate = node.alternate;
    if (!isSubsetOfLanes(node.childLanes, renderLanes)) {
      node.childLanes = mergeLanes(node.childLanes, renderLanes);
      if (alternate !== null) {
        alternate.childLanes = mergeLanes(alternate.childLanes, renderLanes);
      }
    } else if (alternate !== null && !isSubsetOfLanes(alternate.childLanes, renderLanes)) {
      alternate.childLanes = mergeLanes(alternate.childLanes, renderLanes);
    } else {}
    if (node === propagationRoot) {
      break;
    }
    node = node.return;
  }
  
}
function propagateContextChanges<T>(workInProgress: Fiber, contexts: Array<unknown>, renderLanes: Lanes, forcePropagateEntireTree: boolean): void {
  let fiber = workInProgress.child;
  if (fiber !== null) {
    fiber.return = workInProgress;
  }
  while (fiber !== null) {
    let nextFiber;
    const list = fiber.dependencies;
    if (list !== null) {
      nextFiber = fiber.child;
      let dep = list.firstContext;
      findChangedDep: while (dep !== null) {
        const dependency = dep;
        const consumer = fiber;
        findContext: for (let i = 0; i < contexts.length; i++) {
          const context: ReactContext<T> = (contexts[i] as ReactContext<T>);
          if (dependency.context === context) {
            consumer.lanes = mergeLanes(consumer.lanes, renderLanes);
            const alternate = consumer.alternate;
            if (alternate !== null) {
              alternate.lanes = mergeLanes(alternate.lanes, renderLanes);
            }
            scheduleContextWorkOnParentPath(consumer.return, renderLanes, workInProgress);
            if (!forcePropagateEntireTree) {
              nextFiber = null;
            }
            break findChangedDep;
          }
        }
        dep = dependency.next;
      }
    } else if (fiber.tag === DehydratedFragment) {
      const parentSuspense = fiber.return;
      if (parentSuspense === null) {
        throw new Error("We just came from a parent so we must have had a parent. This is a bug in React.");
      }
      parentSuspense.lanes = mergeLanes(parentSuspense.lanes, renderLanes);
      const alternate = parentSuspense.alternate;
      if (alternate !== null) {
        alternate.lanes = mergeLanes(alternate.lanes, renderLanes);
      }
      scheduleContextWorkOnParentPath(parentSuspense, renderLanes, workInProgress);
      nextFiber = null;
    } else if (fiber.tag === SuspenseComponent && fiber.memoizedState !== null && (fiber.memoizedState as Record<string | symbol, unknown>).dehydrated === null) {
      fiber.lanes = mergeLanes(fiber.lanes, renderLanes);
      const alternate = fiber.alternate;
      if (alternate !== null) {
        alternate.lanes = mergeLanes(alternate.lanes, renderLanes);
      }
      scheduleContextWorkOnParentPath(fiber.return, renderLanes, workInProgress);
      nextFiber = fiber.child;
    } else {
      nextFiber = fiber.child;
    }
    if (nextFiber !== null) {
      nextFiber.return = fiber;
    } else {
      nextFiber = fiber;
      while (nextFiber !== null) {
        if (nextFiber === workInProgress) {
          nextFiber = null;
          break;
        }
        const sibling = nextFiber.sibling;
        if (sibling !== null) {
          sibling.return = nextFiber.return;
          nextFiber = sibling;
          break;
        }
        nextFiber = nextFiber.return;
      }
    }
    fiber = nextFiber;
  }
}
export function lazilyPropagateParentContextChanges(current: Fiber, workInProgress: Fiber, renderLanes: Lanes): boolean {
  const forcePropagateEntireTree = false;
  return propagateParentContextChanges(current, workInProgress, renderLanes, forcePropagateEntireTree);
}
export function propagateParentContextChangesToDeferredTree(current: Fiber, workInProgress: Fiber, renderLanes: Lanes) {
  const forcePropagateEntireTree = true;
  propagateParentContextChanges(current, workInProgress, renderLanes, forcePropagateEntireTree);
}
function propagateParentContextChanges(current: Fiber, workInProgress: Fiber, renderLanes: Lanes, forcePropagateEntireTree: boolean): boolean {
  let contexts: unknown = null;
  let parent: null | Fiber = workInProgress;
  let isInsidePropagationBailout = forcePropagateEntireTree;
  while (parent !== null) {
    if (!isInsidePropagationBailout) {
      if ((parent.flags & NeedsPropagation) !== NoFlags) {
        isInsidePropagationBailout = true;
      } else if ((parent.flags & DidPropagateContext) !== NoFlags) {
        break;
      }
    }
    if (parent.tag === ContextProvider) {
      const currentParent = parent.alternate;
      if (currentParent === null) {
        throw new Error("Should have a current fiber. This is a bug in React.");
      }
      const oldProps = currentParent.memoizedProps;
      if (oldProps !== null) {
        const context: ReactContext<unknown> = (parent.type as ReactContext<unknown>);
        const newProps = parent.pendingProps;
        const newValue = (newProps as Record<string | symbol, unknown>).value;
        const oldValue = (oldProps! as DynamicValue).value;
        if (!is(newValue, oldValue)) {
          if (contexts !== null) {
            (contexts! as { push: (...args: Array<unknown>) => unknown }).push(context);
          } else {
            contexts = [context];
          }
        }
      }
    } else if (parent === getHostTransitionProvider()) {
      const currentParent = parent.alternate;
      if (currentParent === null) {
        throw new Error("Should have a current fiber. This is a bug in React.");
      }
      const oldStateHook: Hook = (currentParent.memoizedState as Hook);
      const oldState: TransitionStatus = (oldStateHook.memoizedState as number);
      const newStateHook: Hook = (parent.memoizedState as Hook);
      const newState: TransitionStatus = (newStateHook.memoizedState as number);
      if (oldState !== newState) {
        if (contexts !== null) {
          (contexts! as { push: (...args: Array<unknown>) => unknown }).push(HostTransitionContext);
        } else {
          contexts = [HostTransitionContext];
        }
      }
    }
    parent = parent.return;
  }
  if (contexts !== null) {
    propagateContextChanges(workInProgress, (contexts as unknown[]), renderLanes, forcePropagateEntireTree);
  }
  workInProgress.flags |= DidPropagateContext;
  return contexts !== null;
}
export function checkIfContextChanged(currentDependencies: Dependencies): boolean {
  let dependency = currentDependencies.firstContext;
  while (dependency !== null) {
    const context = dependency.context;
    const newValue = isPrimaryRenderer ? context._currentValue : context._currentValue2;
    const oldValue = dependency.memoizedValue;
    if (!is(newValue, oldValue)) {
      return true;
    }
    dependency = dependency.next;
  }
  return false;
}
export function prepareToReadContext(workInProgress: Fiber, renderLanes: Lanes): void {
  currentlyRenderingFiber = workInProgress;
  lastContextDependency = null;
  const dependencies = workInProgress.dependencies;
  if (dependencies !== null) {
    dependencies.firstContext = null;
  }
}
export function readContext<T>(context: ReactContext<T>): T {
  
  return readContextForConsumer(currentlyRenderingFiber, context);
}
export function readContextDuringReconciliation<T>(consumer: Fiber, context: ReactContext<T>, renderLanes: Lanes): T {
  if (currentlyRenderingFiber === null) {
    prepareToReadContext(consumer, renderLanes);
  }
  return readContextForConsumer(consumer, context);
}
function readContextForConsumer<T>(consumer: Fiber | null, context: ReactContext<T>): T {
  const value = (isPrimaryRenderer ? context._currentValue : context._currentValue2) as T;
  const contextItem = {
    context: context as unknown as ReactContext<unknown>,
    memoizedValue: value,
    next: null
  };
  if (lastContextDependency === null) {
    if (consumer === null) {
      throw new Error("Context can only be read while React is rendering. " + "In classes, you can read it in the render method or getDerivedStateFromProps. " + "In function components, you can read it directly in the function body, but not " + "inside Hooks like useReducer() or useMemo().");
    }
    lastContextDependency = contextItem;
    consumer.dependencies = ({
      lanes: NoLanes,
      firstContext: contextItem
    });
    consumer.flags |= NeedsPropagation;
  } else {
    lastContextDependency = lastContextDependency.next = contextItem;
  }
  return value;
}