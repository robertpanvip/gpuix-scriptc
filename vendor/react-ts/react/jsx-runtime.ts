// JSX runtime for the scriptc-targeted React port. Replaces the npm
// `react/jsx-runtime` entry so compiled JSX does not pull node_modules.
export { Fragment, jsx, jsxs, jsxDEV } from "./src/jsx/ReactJSX";
