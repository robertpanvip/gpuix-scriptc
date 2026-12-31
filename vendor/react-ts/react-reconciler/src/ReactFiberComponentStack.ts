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
      return describeBuiltInComponentFrame((fiber.type as string));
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
      return describeFunctionComponentFrame((fiber.type as Function));
    case ForwardRef:
      return describeFunctionComponentFrame((fiber.type as { render: Function }).render);
    case ClassComponent:
      return describeClassComponentFrame((fiber.type as Function));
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
      
      previous = node;
      node = (node.return as Fiber);
    } while (node);
    return info;
  } catch (x) {
    return "\nError generating stack: " + (x as Record<string | symbol, unknown>).message + "\n" + (x as Record<string | symbol, unknown>).stack;
  }
}
function describeFunctionComponentFrameWithoutLineNumber(fn: Function): string {
  const name = fn ? (fn as unknown as Record<string | symbol, unknown>).displayName || fn.name : "";
  return name ? describeBuiltInComponentFrame((name as string)) : "";
}
export function getOwnerStackByFiberInDev(workInProgress: Fiber): string {
  {
    return "";
  }
  try {
    let info = "";
    if (workInProgress.tag === HostText) {
      workInProgress = workInProgress.return as Fiber;
    }
    switch (workInProgress.tag) {
      case HostHoistable:
      case HostSingleton:
      case HostComponent:
        info += describeBuiltInComponentFrame((workInProgress.type as string));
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
          info += describeFunctionComponentFrameWithoutLineNumber((workInProgress.type as Function));
        }
        break;
      case ForwardRef:
        if (!workInProgress._debugOwner && info === "") {
          info += describeFunctionComponentFrameWithoutLineNumber((workInProgress.type as { render: Function }).render);
        }
        break;
    }
    let owner: unknown = workInProgress;
    while (owner) {
      const ownerProps: Record<string, unknown> = (owner as Record<string, unknown>);
      if (typeof ownerProps.tag === "number") {
        const fiber: Fiber = owner as Fiber;
        owner = fiber._debugOwner;
        const debugStack = fiber._debugStack;
        if (owner && debugStack) {
          const formattedStack = formatOwnerStack((debugStack as Error));
          if (formattedStack !== "") {
            info += "\n" + formattedStack;
          }
        }
      } else if (ownerProps.debugStack != null) {
        const ownerStack: Error = (ownerProps.debugStack as Error);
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
    return "\nError generating stack: " + (x as Record<string | symbol, unknown>).message + "\n" + (x as Record<string | symbol, unknown>).stack;
  }
}