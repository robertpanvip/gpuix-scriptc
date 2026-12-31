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
  
}
export function defaultOnCaughtError(error: unknown, errorInfo: {
  readonly componentStack?: string | null | undefined;
  readonly errorBoundary?: React.ComponentType | null | undefined;
}): void {
  {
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
    
    const error = errorInfo.value as unknown;
    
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
    
    const error = errorInfo.value as unknown;
    const onCaughtError = root.onCaughtError;
    onCaughtError(error, {
      componentStack: errorInfo.stack,
      errorBoundary: ((boundary.tag === ClassComponent ? boundary.stateNode : null as ComponentType | null | undefined) as ComponentType | null | undefined)
    });
  } catch (e) {
    setTimeout(() => {
      throw e;
    });
  }
}