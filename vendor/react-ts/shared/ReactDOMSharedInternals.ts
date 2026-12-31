import * as ReactDOM from "react-dom";
const ReactDOMSharedInternals: unknown = (ReactDOM as unknown as Record<string, unknown>).__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
export default ReactDOMSharedInternals;