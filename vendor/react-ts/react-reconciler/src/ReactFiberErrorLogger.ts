// @ts-nocheck
import type { Fiber, FiberRoot } from "./ReactInternalTypes";
import type { CapturedValue } from "./ReactCapturedValue";
import getComponentNameFromFiber from "react-reconciler/src/getComponentNameFromFiber";
import { ClassComponent } from "./ReactWorkTags";
import reportGlobalError from "shared/reportGlobalError";
import ReactSharedInternals from "shared/ReactSharedInternals";
import { bindToConsole } from "./ReactFiberConfig";
let componentName: null | string = null;
let errorBoundaryName: null | string = null;
export function defaultOnUncaughtError(error: unknown, errorInfo: {
  readonly componentStack?: string | null | undefined;
}): void {
  reportGlobalError(error);
  if (__DEV__) {
    const componentNameMessage = componentName ? `An error occurred in the <${componentName}> component.` : "An error occurred in one of your React components.";
    const errorBoundaryMessage = "Consider adding an error boundary to your tree to customize error handling behavior.\n" + "Visit https://react.dev/link/error-boundaries to learn more about error boundaries.";
    try {
      console.warn("%s\n\n%s\n", componentNameMessage, errorBoundaryMessage);
    } finally {}
  }
}
export function defaultOnCaughtError(error: unknown, errorInfo: {
  readonly componentStack?: string | null | undefined;
  readonly errorBoundary?: React.ComponentType | null | undefined;
}): void {
  if (__DEV__) {
    const componentNameMessage = componentName ? `The above error occurred in the <${componentName}> component.` : "The above error occurred in one of your React components.";
    const recreateMessage = `React will try to recreate this component tree from scratch ` + `using the error boundary you provided, ${errorBoundaryName || "Anonymous"}.`;
    try {
      if (typeof error === "object" && error !== null && typeof error.environmentName === "string") {
        bindToConsole("error", ["%o\n\n%s\n\n%s\n", error, componentNameMessage, recreateMessage], error.environmentName)();
      } else {
        console.error("%o\n\n%s\n\n%s\n", error, componentNameMessage, recreateMessage);
      }
    } finally {}
  } else {
    console["error"](error);
  }
}
export function defaultOnRecoverableError(error: unknown, errorInfo: {
  readonly componentStack?: string | null | undefined;
}) {
  reportGlobalError(error);
}
export function logUncaughtError(root: FiberRoot, errorInfo: CapturedValue<unknown>): void {
  try {
    if (__DEV__) {
      componentName = errorInfo.source ? getComponentNameFromFiber(errorInfo.source) : null;
      errorBoundaryName = null;
    }
    const error = errorInfo.value as any;
    if (__DEV__ && ReactSharedInternals.actQueue !== null) {
      ReactSharedInternals.thrownErrors.push(error);
      return;
    }
    const onUncaughtError = root.onUncaughtError;
    onUncaughtError(error, {
      componentStack: errorInfo.stack
    });
  } catch (e) {
    setTimeout(() => {
      throw e;
    });
  }
}
export function logCaughtError(root: FiberRoot, boundary: Fiber, errorInfo: CapturedValue<unknown>): void {
  try {
    if (__DEV__) {
      componentName = errorInfo.source ? getComponentNameFromFiber(errorInfo.source) : null;
      errorBoundaryName = getComponentNameFromFiber(boundary);
    }
    const error = errorInfo.value as any;
    const onCaughtError = root.onCaughtError;
    onCaughtError(error, {
      componentStack: errorInfo.stack,
      errorBoundary: boundary.tag === ClassComponent ? boundary.stateNode : null
    });
  } catch (e) {
    setTimeout(() => {
      throw e;
    });
  }
}