import type { ReactContext, ReactConsumerType } from "shared/ReactTypes";
import type { Fiber } from "./ReactInternalTypes";
import { enableLegacyHidden, enableViewTransition } from "shared/ReactFeatureFlags";
import { FunctionComponent, ClassComponent, HostRoot, HostPortal, HostComponent, HostHoistable, HostSingleton, HostText, Fragment, Mode, ContextConsumer, ContextProvider, ForwardRef, Profiler, SuspenseComponent, MemoComponent, SimpleMemoComponent, LazyComponent, DehydratedFragment, SuspenseListComponent, ScopeComponent, OffscreenComponent, LegacyHiddenComponent, TracingMarkerComponent, Throw, ViewTransitionComponent, ActivityComponent } from "react-reconciler/src/ReactWorkTags";
import getComponentNameFromType from "shared/getComponentNameFromType";
import { REACT_STRICT_MODE_TYPE } from "shared/ReactSymbols";
import type { ReactComponentInfo } from "../../shared/ReactTypes";
function getWrappedName(outerType: unknown, innerType: unknown, wrapperName: string): string {
  const functionName = (innerType as { displayName: string; name: string }).displayName || (innerType as { displayName: string; name: string }).name || "";
  return (((outerType as { displayName: unknown }).displayName || (functionName !== "" ? `${wrapperName}(${functionName})` : wrapperName) as string) as string);
}
function getContextName(type: ReactContext<unknown>) {
  return type.displayName || "Context";
}
export function getComponentNameFromOwner(owner: Fiber | ReactComponentInfo): string | null {
  const fiberOwner = owner as unknown as Fiber;
  if (typeof fiberOwner.tag === "number") {
    return getComponentNameFromFiber(fiberOwner);
  }
  const infoOwner = owner as unknown as ReactComponentInfo;
  if (typeof infoOwner.name === "string") {
    return infoOwner.name;
  }
  return null;
}
export default function getComponentNameFromFiber(fiber: Fiber): string | null {
  const {
    tag,
    type
  } = fiber;
  switch (tag) {
    case ActivityComponent:
      return "Activity";
    case ContextConsumer:
      const consumer: ReactConsumerType<unknown> = type as ReactConsumerType<unknown>;
      return getContextName(consumer._context) + ".Consumer";
    case ContextProvider:
      const context: ReactContext<unknown> = type as ReactContext<unknown>;
      return getContextName(context);
    case DehydratedFragment:
      return "DehydratedFragment";
    case ForwardRef:
      return getWrappedName(type, (type as Record<string | symbol, unknown>).render, "ForwardRef");
    case Fragment:
      return "Fragment";
    case HostHoistable:
    case HostSingleton:
    case HostComponent:
      return (type as string | null);
    case HostPortal:
      return "Portal";
    case HostRoot:
      return "Root";
    case HostText:
      return "Text";
    case LazyComponent:
      return getComponentNameFromType(type);
    case Mode:
      if (type === REACT_STRICT_MODE_TYPE) {
        return "StrictMode";
      }
      return "Mode";
    case OffscreenComponent:
      if (fiber.return !== null) {
        return getComponentNameFromFiber(fiber.return);
      }
      return null;
    case Profiler:
      return "Profiler";
    case ScopeComponent:
      return "Scope";
    case SuspenseComponent:
      return "Suspense";
    case SuspenseListComponent:
      return "SuspenseList";
    case TracingMarkerComponent:
      return "TracingMarker";
    case ViewTransitionComponent:
      if (enableViewTransition) {
        return "ViewTransition";
      }
      break;
    case ClassComponent:
    case FunctionComponent:
    case MemoComponent:
    case SimpleMemoComponent:
      if (typeof type === "function") {
        return (((type as unknown as { displayName: unknown }).displayName || type.name || null as string | null) as string | null);
      }
      if (typeof type === "string") {
        return type;
      }
      break;
    case LegacyHiddenComponent:
      if (enableLegacyHidden) {
        return "LegacyHidden";
      }
      break;
    case Throw:
      {
        
        return null;
      }
  }
  return null;
}