import getComponentNameFromType from "shared/getComponentNameFromType";
import type { ReactElement as JsxReactElement } from "shared/ReactElementType";
import ReactSharedInternals from "shared/ReactSharedInternals";
import hasOwnProperty from "shared/hasOwnProperty";
import assign from "shared/assign";
import { REACT_ELEMENT_TYPE, REACT_FRAGMENT_TYPE, REACT_LAZY_TYPE, REACT_OPTIMISTIC_KEY } from "shared/ReactSymbols";
import { checkKeyStringCoercion } from "shared/CheckStringCoercion";
import isArray from "shared/isArray";
import { ownerStackLimit, enableOptimisticKey } from "shared/ReactFeatureFlags";
// Original: `const createTask = __DEV__ ? console.createTask : null`.
// console.createTask is not available in scriptc's static environment; a no-op
// task keeps the dev-only debugTask path working without a console hook.
const createTask: ((name: string) => unknown) | null = (_name: string): unknown => ({
  run: <T>(fn: T): T => fn,
});
function getTaskName(type: unknown) {
  if (type === REACT_FRAGMENT_TYPE) {
    return "<>";
  }
  if (typeof type === "object" && type !== null && (type as Record<string | symbol, unknown>).$$typeof === REACT_LAZY_TYPE) {
    return "<...>";
  }
  try {
    const name = getComponentNameFromType(type);
    return name ? "<" + name + ">" : "<...>";
  } catch (x) {
    return "<...>";
  }
}
function getOwner() {
  
  return null;
}
const ownerStackTraceLimit = 10;
function UnknownOwner() {
  return (() => Error("react-stack-top-frame"))();
}
const createFakeCallStack = {
  react_stack_bottom_frame: function (callStackForError: () => unknown) {
    return callStackForError();
  }
};
let specialPropKeyWarningShown;
let didWarnAboutElementRef;
let didWarnAboutOldJSXRuntime;
let unknownOwnerDebugStack;
let unknownOwnerDebugTask;

function hasValidRef(config: Record<string, unknown>) {
  
  return config.ref !== undefined;
}
function hasValidKey(config: Record<string, unknown>) {
  
  return config.key !== undefined;
}
function defineKeyPropWarningGetter(props: Record<string, unknown>, displayName: string) {
  
}
function elementRefGetterWithDeprecationWarning(element: unknown): unknown {
  
  return null;
}
function ReactElement(type: unknown, key: unknown, props: Record<string, unknown>, owner: unknown, debugStack: unknown, debugTask: unknown) {
  const refProp = props.ref;
  const ref = refProp !== undefined ? refProp : null;
  let element;
  {
    element = {
      $$typeof: REACT_ELEMENT_TYPE,
      type,
      key,
      ref,
      props
    };
  }
  
  return element;
}
export function jsxProd(type: unknown, config: Record<string, unknown>, maybeKey: unknown) {
  let key: unknown = null;
  if (maybeKey !== undefined) {
    if (enableOptimisticKey && maybeKey === REACT_OPTIMISTIC_KEY) {
      key = REACT_OPTIMISTIC_KEY;
    } else {
      
      key = "" + maybeKey;
    }
  }
  if (hasValidKey(config)) {
    if (enableOptimisticKey && config.key === REACT_OPTIMISTIC_KEY) {
      key = REACT_OPTIMISTIC_KEY;
    } else {
      
      key = "" + config.key;
    }
  }
  let props;
  if (!("key" in config)) {
    props = config;
  } else {
    props = {};
    for (const propName in config) {
      if (propName !== "key") {
        (props as Record<string | symbol, unknown>)[propName] = config[propName];
      }
    }
  }
  return ReactElement(type, key, props, getOwner(), undefined, undefined);
}
export function jsxProdSignatureRunningInDevWithDynamicChildren(type: unknown, config: Record<string, unknown>, maybeKey: unknown) {
  
}
export function jsxProdSignatureRunningInDevWithStaticChildren(type: unknown, config: Record<string, unknown>, maybeKey: unknown) {
  
}
const didWarnAboutKeySpread = {};
export function jsxDEV(type: unknown, config: Record<string, unknown>, maybeKey: unknown, isStaticChildren: boolean) {
  const prevOwnerStacks = ReactSharedInternals.recentlyCreatedOwnerStacks;
  ReactSharedInternals.recentlyCreatedOwnerStacks = (prevOwnerStacks + 1 as 0);
  const trackActualOwner = false;
  let debugStackDEV: unknown = false;
  
  return jsxDEVImpl(type, config, maybeKey, isStaticChildren, debugStackDEV, false);
}
function jsxDEVImpl(type: unknown, config: Record<string, unknown>, maybeKey: unknown, isStaticChildren: boolean, debugStack: unknown, debugTask: unknown) {
  
}
export function createElement(type: unknown, config: Record<string, unknown>, ...childrenArgs: Array<unknown>) {
  
  let propName;
  const props = {};
  let key: unknown = null;
  if (config != null) {
    
    if (hasValidKey(config)) {
      if (enableOptimisticKey && config.key === REACT_OPTIMISTIC_KEY) {
        key = REACT_OPTIMISTIC_KEY;
      } else {
        
        key = "" + config.key;
      }
    }
    for (propName in config) {
      if (hasOwnProperty.call(config, propName) && propName !== "key" && propName !== "__self" && propName !== "__source") {
        (props as Record<string | symbol, unknown>)[propName] = config[propName];
      }
    }
  }
  const childrenLength = childrenArgs.length;
  if (childrenLength === 1) {
    (props as Record<string | symbol, unknown>).children = childrenArgs[0];
  } else if (childrenLength > 1) {
    const childArray = Array(childrenLength);
    for (let i = 0; i < childrenLength; i++) {
      childArray[i] = childrenArgs[i];
    }
    
    (props as Record<string | symbol, unknown>).children = childArray;
  }
  if (type && (type as Record<string | symbol, unknown>).defaultProps) {
    const defaultProps = (type as Record<string | symbol, unknown>).defaultProps;
    for (propName in defaultProps as Record<string, unknown>) {
      if ((props as Record<string | symbol, unknown>)[propName] === undefined) {
        (props as Record<string | symbol, unknown>)[propName] = (defaultProps as Record<string | symbol, unknown>)[propName];
      }
    }
  }
  
  const prevOwnerStacks = ReactSharedInternals.recentlyCreatedOwnerStacks;
  ReactSharedInternals.recentlyCreatedOwnerStacks = (prevOwnerStacks + 1 as 0);
  const trackActualOwner = false;
  let debugStackDEV: unknown = false;
  
  return ReactElement(type, key, props, getOwner(), debugStackDEV, false);
}
export function cloneAndReplaceKey(oldElement: JsxReactElement, newKey: unknown) {
  const clonedElement = ReactElement(oldElement.type as unknown as Record<string, unknown>, newKey, oldElement.props as Record<string, unknown>, (undefined), false, false);
  
  return clonedElement;
}
export function cloneElement(element: JsxReactElement, config: Record<string, unknown>, ...childrenArgs: Array<unknown>) {
  if (element === null || element === undefined) {
    throw new Error(`The argument must be a React element, but you passed ${element}.`);
  }
  let propName;
  const props = assign({}, element.props as Record<string, unknown>);
  let key = element.key;
  let owner = (undefined);
  if (config != null) {
    if (hasValidRef(config)) {
      owner = (undefined);
    }
    if (hasValidKey(config)) {
      if (enableOptimisticKey && config.key === REACT_OPTIMISTIC_KEY) {
        key = REACT_OPTIMISTIC_KEY;
      } else {
        
        key = "" + config.key;
      }
    }
    for (propName in config) {
      if (hasOwnProperty.call(config, propName) && propName !== "key" && propName !== "__self" && propName !== "__source" && !(propName === "ref" && config.ref === undefined)) {
        (props as Record<string | symbol, unknown>)[propName] = config[propName];
      }
    }
  }
  const childrenLength = childrenArgs.length;
  if (childrenLength === 1) {
    (props as Record<string | symbol, unknown>).children = childrenArgs[0];
  } else if (childrenLength > 1) {
    const childArray = Array(childrenLength);
    for (let i = 0; i < childrenLength; i++) {
      childArray[i] = childrenArgs[i];
    }
    (props as Record<string | symbol, unknown>).children = childArray;
  }
  const clonedElement = ReactElement(element.type, key, (props as Record<string, unknown>), owner, false, false);
  for (let i = 0; i < childrenArgs.length; i++) {
    validateChildKeys(childrenArgs[i]);
  }
  return clonedElement;
}
function validateChildKeys(node: unknown) {
  
}
export function isValidElement(object: unknown) {
  return typeof object === "object" && object !== null && (object as Record<string | symbol, unknown>).$$typeof === REACT_ELEMENT_TYPE;
}
export function isLazyType(object: unknown) {
  return typeof object === "object" && object !== null && (object as Record<string | symbol, unknown>).$$typeof === REACT_LAZY_TYPE;
}