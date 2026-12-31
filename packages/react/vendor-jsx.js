// ../../vendor/react-ts/shared/ReactSymbols.ts
var REACT_LEGACY_ELEMENT_TYPE = Symbol.for("react.element");
var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element");
var REACT_PORTAL_TYPE = Symbol.for("react.portal");
var REACT_FRAGMENT_TYPE = Symbol.for("react.fragment");
var REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode");
var REACT_PROFILER_TYPE = Symbol.for("react.profiler");
var REACT_CONSUMER_TYPE = Symbol.for("react.consumer");
var REACT_CONTEXT_TYPE = Symbol.for("react.context");
var REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref");
var REACT_SUSPENSE_TYPE = Symbol.for("react.suspense");
var REACT_SUSPENSE_LIST_TYPE = Symbol.for("react.suspense_list");
var REACT_MEMO_TYPE = Symbol.for("react.memo");
var REACT_LAZY_TYPE = Symbol.for("react.lazy");
var REACT_SCOPE_TYPE = Symbol.for("react.scope");
var REACT_ACTIVITY_TYPE = Symbol.for("react.activity");
var REACT_LEGACY_HIDDEN_TYPE = Symbol.for("react.legacy_hidden");
var REACT_TRACING_MARKER_TYPE = Symbol.for("react.tracing_marker");
var REACT_MEMO_CACHE_SENTINEL = Symbol.for("react.memo_cache_sentinel");
var REACT_VIEW_TRANSITION_TYPE = Symbol.for("react.view_transition");
var REACT_RECOVERABLE_TYPE = Symbol.for("react.recoverable");
var REACT_LEDGER_TOTAL_TYPE = Symbol.for("react.ledger_total");
var REACT_LEDGER_DATA_TYPE = Symbol.for("react.ledger_data");
var REACT_OPTIMISTIC_KEY = Symbol.for("react.optimistic_key");

// ../../vendor/react-ts/shared/ReactFeatureFlags.ts
var enableOptimisticKey = false;

// ../../vendor/react-ts/shared/getComponentNameFromType.ts
var REACT_CLIENT_REFERENCE = Symbol.for("react.client.reference");

// ../../vendor/react-ts/react/src/jsx/ReactJSXElement.ts
function getOwner() {
  return null;
}
function hasValidKey(config) {
  return config.key !== void 0;
}
function ReactElement(type, key, props, owner, debugStack, debugTask) {
  const refProp = props.ref;
  const ref = refProp !== void 0 ? refProp : null;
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
function jsxProd(type, config, maybeKey) {
  let key = null;
  if (maybeKey !== void 0) {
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
        props[propName] = config[propName];
      }
    }
  }
  return ReactElement(type, key, props, getOwner(), void 0, void 0);
}

// ../../vendor/react-ts/react/src/jsx/ReactJSX.ts
var jsx = jsxProd;
var jsxs = jsxProd;
var jsxDEV = void 0;
export {
  REACT_FRAGMENT_TYPE as Fragment,
  jsx,
  jsxDEV,
  jsxs
};
