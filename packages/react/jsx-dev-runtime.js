// The static vendor runtime exports jsx/jsxs; alias jsxDEV so both prod and
// dev JSX transforms resolve to the same PAN implementation without npm React.
export { jsx as jsxDEV, jsx, jsxs, Fragment } from "./vendor-jsx.js"
