import type { Fiber } from "./ReactInternalTypes";
import type { StackCursor } from "./ReactFiberStack";
import { disableLegacyContext } from "shared/ReactFeatureFlags";
import { ClassComponent, HostRoot } from "./ReactWorkTags";
import getComponentNameFromFiber from "react-reconciler/src/getComponentNameFromFiber";
import { createCursor, push, pop } from "./ReactFiberStack";
let warnedAboutMissingGetChildContext;

export const emptyContextObject: {} = {};

const contextStackCursor: StackCursor<Object> = createCursor(emptyContextObject);
const didPerformWorkStackCursor: StackCursor<boolean> = createCursor(false);
let previousContext: Object = emptyContextObject;
function getUnmaskedContext(workInProgress: Fiber, Component: Function, didPushOwnContextIfProvider: boolean): Object {
  if (disableLegacyContext) {
    return emptyContextObject;
  } else {
    if (didPushOwnContextIfProvider && isContextProvider(Component)) {
      return previousContext;
    }
    return (contextStackCursor.current as Object);
  }
}
function cacheContext(workInProgress: Fiber, unmaskedContext: Object, maskedContext: Object): void {
  if (disableLegacyContext) {
    return;
  } else {
    const instance = workInProgress.stateNode;
    (instance as Record<string | symbol, unknown>).__reactInternalMemoizedUnmaskedChildContext = unmaskedContext;
    (instance as Record<string | symbol, unknown>).__reactInternalMemoizedMaskedChildContext = maskedContext;
  }
}
function getMaskedContext(workInProgress: Fiber, unmaskedContext: Object): Object {
  if (disableLegacyContext) {
    return emptyContextObject;
  } else {
    const type = workInProgress.type;
    const contextTypes = (type as Record<string | symbol, unknown>).contextTypes;
    if (!contextTypes) {
      return emptyContextObject;
    }
    const instance = workInProgress.stateNode;
    if (instance && (instance as Record<string | symbol, unknown>).__reactInternalMemoizedUnmaskedChildContext === unmaskedContext) {
      return ((instance as Record<string | symbol, unknown>).__reactInternalMemoizedMaskedChildContext as Object);
    }
    const context: {
      [key: string]: $FlowFixMe;
    } = {};
    for (const key in contextTypes) {
      context[key] = (unmaskedContext as Record<string | symbol, unknown>)[key];
    }
    if (instance) {
      cacheContext(workInProgress, unmaskedContext, context);
    }
    return context;
  }
}
function hasContextChanged(): boolean {
  if (disableLegacyContext) {
    return false;
  } else {
    return (didPerformWorkStackCursor.current as boolean);
  }
}
function isContextProvider(type: Function): boolean {
  if (disableLegacyContext) {
    return false;
  } else {
    const childContextTypes = (type as unknown as Record<string | symbol, unknown>).childContextTypes;
    return childContextTypes !== null && childContextTypes !== undefined;
  }
}
function popContext(fiber: Fiber): void {
  if (disableLegacyContext) {
    return;
  } else {
    pop(didPerformWorkStackCursor, fiber);
    pop(contextStackCursor, fiber);
  }
}
function popTopLevelContextObject(fiber: Fiber): void {
  if (disableLegacyContext) {
    return;
  } else {
    pop(didPerformWorkStackCursor, fiber);
    pop(contextStackCursor, fiber);
  }
}
function pushTopLevelContextObject(fiber: Fiber, context: Object, didChange: boolean): void {
  if (disableLegacyContext) {
    return;
  } else {
    if (contextStackCursor.current !== emptyContextObject) {
      throw new Error("Unexpected context found on stack. " + "This error is likely caused by a bug in React. Please file an issue.");
    }
    push(contextStackCursor, context, fiber);
    push(didPerformWorkStackCursor, didChange, fiber);
  }
}
function processChildContext(fiber: Fiber, type: unknown, parentContext: Object): Object {
  if (disableLegacyContext) {
    return parentContext;
  } else {
    const instance = fiber.stateNode;
    const childContextTypes = (type as Record<string | symbol, unknown>).childContextTypes;
    if (typeof (instance as DynamicValue).getChildContext !== "function") {
      
      return parentContext;
    }
    const childContext = (instance as { getChildContext: (...args: Array<unknown>) => unknown }).getChildContext();
    for (const contextKey in childContext as Record<string, unknown>) {
      if (!(contextKey in (childContextTypes as Record<string | symbol, unknown>))) {
        throw new Error(`${getComponentNameFromFiber(fiber) || "Unknown"}.getChildContext(): key "${contextKey}" is not defined in childContextTypes.`);
      }
    }
    return {
      ...parentContext,
      ...(childContext as Record<string, unknown>)
    };
  }
}
function pushContextProvider(workInProgress: Fiber): boolean {
  if (disableLegacyContext) {
    return false;
  } else {
    const instance = workInProgress.stateNode;
    const memoizedMergedChildContext = instance && (instance as Record<string | symbol, unknown>).__reactInternalMemoizedMergedChildContext || emptyContextObject;
    previousContext = (contextStackCursor.current as Object);
    push(contextStackCursor, memoizedMergedChildContext, workInProgress);
    push(didPerformWorkStackCursor, didPerformWorkStackCursor.current, workInProgress);
    return true;
  }
}
function invalidateContextProvider(workInProgress: Fiber, type: unknown, didChange: boolean): void {
  if (disableLegacyContext) {
    return;
  } else {
    const instance = workInProgress.stateNode;
    if (!instance) {
      throw new Error("Expected to have an instance by this point. " + "This error is likely caused by a bug in React. Please file an issue.");
    }
    if (didChange) {
      const mergedContext = processChildContext(workInProgress, type, previousContext);
      (instance as Record<string | symbol, unknown>).__reactInternalMemoizedMergedChildContext = mergedContext;
      pop(didPerformWorkStackCursor, workInProgress);
      pop(contextStackCursor, workInProgress);
      push(contextStackCursor, mergedContext, workInProgress);
      push(didPerformWorkStackCursor, didChange, workInProgress);
    } else {
      pop(didPerformWorkStackCursor, workInProgress);
      push(didPerformWorkStackCursor, didChange, workInProgress);
    }
  }
}
function findCurrentUnmaskedContext(fiber: Fiber): Object {
  if (disableLegacyContext) {
    return emptyContextObject;
  } else {
    let node: Fiber = fiber;
    do {
      switch (node.tag) {
        case HostRoot:
          return (node.stateNode as { context: Object }).context;
        case ClassComponent:
          {
            const Component = node.type;
            if (isContextProvider((Component as Function))) {
              return (node.stateNode as { __reactInternalMemoizedMergedChildContext: Object }).__reactInternalMemoizedMergedChildContext;
            }
            break;
          }
      }
      node = (node.return as Fiber);
    } while (node !== null);
    throw new Error("Found unexpected detached subtree parent. " + "This error is likely caused by a bug in React. Please file an issue.");
  }
}
export { getUnmaskedContext, cacheContext, getMaskedContext, hasContextChanged, popContext, popTopLevelContextObject, pushTopLevelContextObject, processChildContext, isContextProvider, pushContextProvider, invalidateContextProvider, findCurrentUnmaskedContext };