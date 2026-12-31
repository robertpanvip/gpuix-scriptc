import type { ReactElement as JsxReactElement } from "shared/ReactElementType";
import type { ReactNodeList, Thenable, PendingThenable, FulfilledThenable, RejectedThenable } from "shared/ReactTypes";
import isArray from "shared/isArray";
import noop from "shared/noop";
import { getIteratorFn, REACT_ELEMENT_TYPE, REACT_LAZY_TYPE, REACT_PORTAL_TYPE, REACT_OPTIMISTIC_KEY } from "shared/ReactSymbols";
import { enableOptimisticKey } from "shared/ReactFeatureFlags";
import { checkKeyStringCoercion } from "shared/CheckStringCoercion";
import { isValidElement, cloneAndReplaceKey } from "./jsx/ReactJSXElement";
const SEPARATOR = ".";
const SUBSEPARATOR = ":";
function escape(key: string): string {
  const escapeRegex = /[=:]/g;
  const escaperLookup = {
    "=": "=0",
    ":": "=2"
  };
  const escapedString = key.replace(escapeRegex, function (match: string): string {
    return (escaperLookup as Record<string, string>)[match];
  });
  return "$" + escapedString;
}
let didWarnAboutMaps = false;
const userProvidedKeyEscapeRegex = /\/+/g;
function escapeUserProvidedKey(text: string): string {
  return text.replace(userProvidedKeyEscapeRegex, "$&/");
}
function getElementKey(element: unknown, index: number): string {
  if (typeof element === "object" && element !== null && (element as Record<string | symbol, unknown>).key != null) {
    if (enableOptimisticKey && (element as Record<string | symbol, unknown>).key === REACT_OPTIMISTIC_KEY) {
      
      return index.toString(36);
    }
    
    return escape("" + (element as Record<string | symbol, unknown>).key);
  }
  return index.toString(36);
}
function resolveThenable<T>(thenable: Thenable<T>): T {
  switch (thenable.status) {
    case "fulfilled":
      {
        const fulfilledValue: T = thenable.value;
        return fulfilledValue;
      }
    case "rejected":
      {
        const rejectedError = thenable.reason;
        throw rejectedError;
      }
    default:
      {
        if (typeof thenable.status === "string") {
          (thenable as unknown as { then: (...args: Array<unknown>) => unknown }).then(noop, noop);
        } else {
          const pendingThenable: PendingThenable<T> = thenable as unknown as PendingThenable<T>;
          pendingThenable.status = "pending";
          (pendingThenable as unknown as { then: (...args: Array<unknown>) => unknown }).then((fulfilledValue: unknown) => {
            if ((thenable.status as unknown as string) === "pending") {
              const fulfilledThenable: FulfilledThenable<T> = thenable as unknown as FulfilledThenable<T>;
              fulfilledThenable.status = "fulfilled";
              fulfilledThenable.value = (fulfilledValue as T);
            }
          }, (error: unknown) => {
            if ((thenable.status as unknown as string) === "pending") {
              const rejectedThenable: RejectedThenable<T> = thenable as unknown as RejectedThenable<T>;
              rejectedThenable.status = "rejected";
              rejectedThenable.reason = error;
            }
          });
        }
        switch ((thenable as Thenable<T>).status) {
          case "fulfilled":
            {
              const fulfilledThenable: FulfilledThenable<T> = thenable as unknown as FulfilledThenable<T>;
              return fulfilledThenable.value;
            }
          case "rejected":
            {
              const rejectedThenable: RejectedThenable<T> = thenable as unknown as RejectedThenable<T>;
              const rejectedError = rejectedThenable.reason;
              throw rejectedError;
            }
        }
      }
  }
  throw thenable;
}
function mapIntoArray(children: ReactNodeList | null | undefined, array: Array<React$Node>, escapedPrefix: string, nameSoFar: string, callback: (arg0: React$Node | null | undefined) => ReactNodeList | null | undefined): number {
  const type = typeof children;
  if (type === "undefined" || type === "boolean") {
    children = null;
  }
  let invokeCallback = false;
  if (children === null) {
    invokeCallback = true;
  } else {
    switch (type) {
      case "bigint":
      case "string":
      case "number":
        invokeCallback = true;
        break;
      case "object":
        switch ((children as { $$typeof: unknown }).$$typeof) {
          case REACT_ELEMENT_TYPE:
          case REACT_PORTAL_TYPE:
            invokeCallback = true;
            break;
          case REACT_LAZY_TYPE:
            const payload = (children as DynamicValue)._payload;
            const init = (children as { _init: unknown })._init;
            return mapIntoArray((init as (p: unknown) => unknown)(payload), array, escapedPrefix, nameSoFar, callback);
        }
    }
  }
  if (invokeCallback) {
    const child = children;
    let mappedChild = callback(child);
    const childKey = nameSoFar === "" ? SEPARATOR + getElementKey(child, 0) : nameSoFar;
    if (isArray(mappedChild)) {
      let escapedChildKey = "";
      if (childKey != null) {
        escapedChildKey = escapeUserProvidedKey(childKey) + "/";
      }
      mapIntoArray(mappedChild, array, escapedChildKey, "", c => c);
    } else if (mappedChild != null) {
      if (isValidElement(mappedChild)) {
        
        const newChild = cloneAndReplaceKey(mappedChild as unknown as JsxReactElement, escapedPrefix + ((mappedChild as Record<string | symbol, unknown>).key != null && (!child || (child as Record<string | symbol, unknown>).key !== (mappedChild as Record<string | symbol, unknown>).key) ? escapeUserProvidedKey("" + (mappedChild as Record<string | symbol, unknown>).key) + "/" : "") + childKey);
        
        mappedChild = newChild;
      }
      array.push(mappedChild);
    }
    return 1;
  }
  let child;
  let nextName;
  let subtreeCount = 0;
  const nextNamePrefix = nameSoFar === "" ? SEPARATOR : nameSoFar + SUBSEPARATOR;
  if (isArray(children)) {
    for (let i = 0; i < (children as { length: number }).length; i++) {
      child = (children as DynamicValue)[i];
      nextName = nextNamePrefix + getElementKey(child, i);
      subtreeCount += mapIntoArray(child, array, escapedPrefix, nextName, callback);
    }
  } else {
    const iteratorFn = getIteratorFn(children);
    if (typeof iteratorFn === "function") {
      const iterableChildren: Iterable<React$Node> & {
        entries: unknown;
      } = children as Iterable<unknown> & { entries: unknown; };
      
      const iterator = (iteratorFn as unknown as { call: (thisArg: unknown) => { next: () => { done: boolean; value: unknown } } }).call(iterableChildren);
      let step;
      let ii = 0;
      while (!(step = (iterator as { next: () => { done: boolean; value: unknown } }).next()).done) {
        child = (step as Record<string | symbol, unknown>).value;
        nextName = nextNamePrefix + getElementKey(child, ii++);
        subtreeCount += mapIntoArray(child, array, escapedPrefix, nextName, callback);
      }
    } else if (type === "object") {
      if (typeof (children as { then: unknown }).then === "function") {
        return mapIntoArray(resolveThenable(children as Thenable<unknown>), array, escapedPrefix, nameSoFar, callback);
      }
      const childrenString = String(children as unknown);
      throw new Error(`Objects are not valid as a React child (found: ${childrenString === "[object Object]" ? "object with keys {" + Object.keys(children as object).join(", ") + "}" : childrenString}). ` + "If you meant to render a collection of children, use an array " + "instead.");
    }
  }
  return subtreeCount;
}
type MapFunc = (child: React$Node | null | undefined, index: number) => ReactNodeList | null | undefined;
function mapChildren(children: ReactNodeList | null | undefined, func: MapFunc, context?: unknown): Array<React$Node> | null | undefined {
  if (children == null) {
    return children;
  }
  const result: Array<React$Node> = [];
  let count = 0;
  mapIntoArray(children, result, "", "", function (child) {
    return func.call(context, child, count++);
  });
  return result;
}
function countChildren(children: ReactNodeList | null | undefined): number {
  let n = 0;
  mapChildren(children, () => {
    n++;
  });
  return n;
}
type ForEachFunc = (child: React$Node | null | undefined, index?: number) => void;
function forEachChildren(children: ReactNodeList | null | undefined, forEachFunc: ForEachFunc, forEachContext?: unknown): void {
  // Rewrite of `forEachFunc.apply(this, arguments)`: scriptc cannot lower the
  // `arguments` binding. mapChildren invokes the callback as
  // `func.call(context, child, count++)`, so forward both parameters.
  mapChildren(children, (child, index) => {
    forEachFunc.call(forEachContext, child, index);
  }, forEachContext);
}
function toArray(children: ReactNodeList | null | undefined): Array<React$Node> {
  return mapChildren(children, child => child) || [];
}
function onlyChild<T>(children: T): T {
  if (!isValidElement(children)) {
    throw new Error("React.Children.only expected to receive a single React element child.");
  }
  return children;
}
export { forEachChildren as forEach, mapChildren as map, countChildren as count, onlyChild as only, toArray };