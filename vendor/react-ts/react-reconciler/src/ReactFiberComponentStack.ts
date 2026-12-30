// @ts-nocheck
import { enableViewTransition } from "shared/ReactFeatureFlags";
import type { Fiber } from "./ReactInternalTypes";
import type { ReactComponentInfo } from "shared/ReactTypes";
import { HostComponent, HostHoistable, HostSingleton, LazyComponent, SuspenseComponent, SuspenseListComponent, FunctionComponent, ForwardRef, SimpleMemoComponent, ClassComponent, HostText, ViewTransitionComponent, ActivityComponent } from "./ReactWorkTags";
import { describeBuiltInComponentFrame, describeFunctionComponentFrame, describeClassComponentFrame, describeDebugInfoFrame } from "shared/ReactComponentStackFrame";
import { formatOwnerStack } from "shared/ReactOwnerStackFrames";
function describeFiber(fiber: Fiber, childFiber: null | Fiber): string {
  switch (fiber.tag) {
    case HostHoistable:
    case HostSingleton:
    case HostComponent:
      return describeBuiltInComponentFrame(fiber.type);
    case LazyComponent:
      return describeBuiltInComponentFrame("Lazy");
    case SuspenseComponent:
      if (fiber.child !== childFiber && childFiber !== null) {
        return describeBuiltInComponentFrame("Suspense Fallback");
      }
      return describeBuiltInComponentFrame("Suspense");
    case SuspenseListComponent:
      return describeBuiltInComponentFrame("SuspenseList");
    case FunctionComponent:
    case SimpleMemoComponent:
      return describeFunctionComponentFrame(fiber.type);
    case ForwardRef:
      return describeFunctionComponentFrame(fiber.type.render);
    case ClassComponent:
      return describeClassComponentFrame(fiber.type);
    case ActivityComponent:
      return describeBuiltInComponentFrame("Activity");
    case ViewTransitionComponent:
      if (enableViewTransition) {
        return describeBuiltInComponentFrame("ViewTransition");
      }
    default:
      return "";
  }
}
export function getStackByFiberInDevAndProd(workInProgress: Fiber): string {
  try {
    let info = "";
    let node: Fiber = workInProgress;
    let previous: null | Fiber = null;
    do {
      info += describeFiber(node, previous);
      if (__DEV__) {
        const debugInfo = node._debugInfo;
        if (debugInfo) {
          for (let i = debugInfo.length - 1; i >= 0; i--) {
            const entry = debugInfo[i];
            if (typeof entry.name === "string") {
              info += describeDebugInfoFrame(entry.name, entry.env, entry.debugLocation);
            }
          }
        }
      }
      previous = node;
      node = node.return;
    } while (node);
    return info;
  } catch (x) {
    return "\nError generating stack: " + x.message + "\n" + x.stack;
  }
}
function describeFunctionComponentFrameWithoutLineNumber(fn: Function): string {
  const name = fn ? fn.displayName || fn.name : "";
  return name ? describeBuiltInComponentFrame(name) : "";
}
export function getOwnerStackByFiberInDev(workInProgress: Fiber): string {
  if (!__DEV__) {
    return "";
  }
  try {
    let info = "";
    if (workInProgress.tag === HostText) {
      workInProgress = workInProgress.return as any;
    }
    switch (workInProgress.tag) {
      case HostHoistable:
      case HostSingleton:
      case HostComponent:
        info += describeBuiltInComponentFrame(workInProgress.type);
        break;
      case SuspenseComponent:
        info += describeBuiltInComponentFrame("Suspense");
        break;
      case SuspenseListComponent:
        info += describeBuiltInComponentFrame("SuspenseList");
        break;
      case ActivityComponent:
        info += describeBuiltInComponentFrame("Activity");
        break;
      case ViewTransitionComponent:
        if (enableViewTransition) {
          info += describeBuiltInComponentFrame("ViewTransition");
          break;
        }
      case FunctionComponent:
      case SimpleMemoComponent:
      case ClassComponent:
        if (!workInProgress._debugOwner && info === "") {
          info += describeFunctionComponentFrameWithoutLineNumber(workInProgress.type);
        }
        break;
      case ForwardRef:
        if (!workInProgress._debugOwner && info === "") {
          info += describeFunctionComponentFrameWithoutLineNumber(workInProgress.type.render);
        }
        break;
    }
    let owner: any = workInProgress;
    while (owner) {
      const ownerProps: Record<string, any> = owner;
      if (typeof ownerProps.tag === "number") {
        const fiber: Fiber = owner as any;
        owner = fiber._debugOwner;
        const debugStack = fiber._debugStack;
        if (owner && debugStack) {
          const formattedStack = formatOwnerStack(debugStack);
          if (formattedStack !== "") {
            info += "\n" + formattedStack;
          }
        }
      } else if (ownerProps.debugStack != null) {
        const ownerStack: Error = ownerProps.debugStack;
        owner = ownerProps.owner;
        if (owner && ownerStack) {
          info += "\n" + formatOwnerStack(ownerStack);
        }
      } else {
        break;
      }
    }
    return info;
  } catch (x) {
    return "\nError generating stack: " + x.message + "\n" + x.stack;
  }
}