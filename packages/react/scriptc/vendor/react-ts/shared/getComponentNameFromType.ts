import type { LazyComponent } from "react/src/ReactLazy";
import type { ReactContext, ReactConsumerType } from "shared/ReactTypes";
import { REACT_CONTEXT_TYPE, REACT_CONSUMER_TYPE, REACT_FORWARD_REF_TYPE, REACT_FRAGMENT_TYPE, REACT_PORTAL_TYPE, REACT_MEMO_TYPE, REACT_PROFILER_TYPE, REACT_STRICT_MODE_TYPE, REACT_SUSPENSE_TYPE, REACT_SUSPENSE_LIST_TYPE, REACT_LAZY_TYPE, REACT_TRACING_MARKER_TYPE, REACT_VIEW_TRANSITION_TYPE, REACT_ACTIVITY_TYPE } from "shared/ReactSymbols";
import { enableTransitionTracing, enableViewTransition } from "./ReactFeatureFlags";
function getWrappedName(outerType: unknown, innerType: unknown, wrapperName: string): string {
  const displayName = (outerType as { displayName: unknown }).displayName;
  if (displayName) {
    return (displayName as string);
  }
  const functionName = (innerType as Record<string | symbol, unknown>).displayName || (innerType as Record<string | symbol, unknown>).name || "";
  return functionName !== "" ? `${wrapperName}(${functionName})` : wrapperName;
}
function getContextName(type: ReactContext<unknown>) {
  return type.displayName || "Context";
}
const REACT_CLIENT_REFERENCE = Symbol.for("react.client.reference");
export default function getComponentNameFromType(type: unknown): string | null {
  if (type == null) {
    return null;
  }
  if (typeof type === "function") {
    if ((type as unknown as { $$typeof: unknown }).$$typeof === REACT_CLIENT_REFERENCE) {
      return null;
    }
    return (((type as unknown as { displayName: unknown }).displayName || type.name || null as string | null) as string | null);
  }
  if (typeof type === "string") {
    return type;
  }
  switch (type) {
    case REACT_FRAGMENT_TYPE:
      return "Fragment";
    case REACT_PROFILER_TYPE:
      return "Profiler";
    case REACT_STRICT_MODE_TYPE:
      return "StrictMode";
    case REACT_SUSPENSE_TYPE:
      return "Suspense";
    case REACT_SUSPENSE_LIST_TYPE:
      return "SuspenseList";
    case REACT_ACTIVITY_TYPE:
      return "Activity";
    case REACT_VIEW_TRANSITION_TYPE:
      if (enableViewTransition) {
        return "ViewTransition";
      }
    case REACT_TRACING_MARKER_TYPE:
      if (enableTransitionTracing) {
        return "TracingMarker";
      }
  }
  if (typeof type === "object") {
    
    switch ((type as Record<string | symbol, unknown>).$$typeof) {
      case REACT_PORTAL_TYPE:
        return "Portal";
      case REACT_CONTEXT_TYPE:
        const context: ReactContext<unknown> = type as ReactContext<unknown>;
        return getContextName(context);
      case REACT_CONSUMER_TYPE:
        const consumer: ReactConsumerType<unknown> = type as ReactConsumerType<unknown>;
        return getContextName(consumer._context) + ".Consumer";
      case REACT_FORWARD_REF_TYPE:
        return getWrappedName(type, (type as DynamicValue).render, "ForwardRef");
      case REACT_MEMO_TYPE:
        const outerName = (type as { displayName: unknown }).displayName || null;
        if (outerName !== null) {
          return (outerName as string);
        }
        return getComponentNameFromType((type as Record<string | symbol, unknown>).type) || "Memo";
      case REACT_LAZY_TYPE:
        {
          const lazyComponent: LazyComponent<unknown, unknown> = type as LazyComponent<unknown, unknown>;
          const payload = lazyComponent._payload;
          const init = lazyComponent._init;
          try {
            return getComponentNameFromType(init(payload));
          } catch (x) {
            return null;
          }
        }
    }
  }
  return null;
}