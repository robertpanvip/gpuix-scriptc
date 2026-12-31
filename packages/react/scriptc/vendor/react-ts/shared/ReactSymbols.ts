export const REACT_LEGACY_ELEMENT_TYPE: symbol = Symbol.for("react.element");
export const REACT_ELEMENT_TYPE: symbol = Symbol.for("react.transitional.element");
export const REACT_PORTAL_TYPE: symbol = Symbol.for("react.portal");
export const REACT_FRAGMENT_TYPE: symbol = Symbol.for("react.fragment");
export const REACT_STRICT_MODE_TYPE: symbol = Symbol.for("react.strict_mode");
export const REACT_PROFILER_TYPE: symbol = Symbol.for("react.profiler");
export const REACT_CONSUMER_TYPE: symbol = Symbol.for("react.consumer");
export const REACT_CONTEXT_TYPE: symbol = Symbol.for("react.context");
export const REACT_FORWARD_REF_TYPE: symbol = Symbol.for("react.forward_ref");
export const REACT_SUSPENSE_TYPE: symbol = Symbol.for("react.suspense");
export const REACT_SUSPENSE_LIST_TYPE: symbol = Symbol.for("react.suspense_list");
export const REACT_MEMO_TYPE: symbol = Symbol.for("react.memo");
export const REACT_LAZY_TYPE: symbol = Symbol.for("react.lazy");
export const REACT_SCOPE_TYPE: symbol = Symbol.for("react.scope");
export const REACT_ACTIVITY_TYPE: symbol = Symbol.for("react.activity");
export const REACT_LEGACY_HIDDEN_TYPE: symbol = Symbol.for("react.legacy_hidden");
export const REACT_TRACING_MARKER_TYPE: symbol = Symbol.for("react.tracing_marker");
export const REACT_MEMO_CACHE_SENTINEL: symbol = Symbol.for("react.memo_cache_sentinel");
export const REACT_VIEW_TRANSITION_TYPE: symbol = Symbol.for("react.view_transition");
export const REACT_RECOVERABLE_TYPE: symbol = Symbol.for("react.recoverable");
export const REACT_LEDGER_TOTAL_TYPE: symbol = Symbol.for("react.ledger_total");
export const REACT_LEDGER_DATA_TYPE: symbol = Symbol.for("react.ledger_data");
const MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
const FAUX_ITERATOR_SYMBOL = "@@iterator";
export function getIteratorFn(maybeIterable: unknown | null | undefined): ((iterable: unknown) => Iterator<unknown> | null | undefined) | null | undefined {
  if (maybeIterable === null || typeof maybeIterable !== "object") {
    return null;
  }
  const iterable = maybeIterable as Record<string | symbol, unknown>;
  const maybeIterator = MAYBE_ITERATOR_SYMBOL && iterable[MAYBE_ITERATOR_SYMBOL] || iterable[FAUX_ITERATOR_SYMBOL];
  if (typeof maybeIterator === "function") {
    return maybeIterator as (iterable: unknown) => Iterator<unknown> | null | undefined;
  }
  return null;
}
export const ASYNC_ITERATOR = Symbol.asyncIterator;
export const REACT_OPTIMISTIC_KEY: unknown = Symbol.for("react.optimistic_key");
export type ReactOptimisticKey = unknown;