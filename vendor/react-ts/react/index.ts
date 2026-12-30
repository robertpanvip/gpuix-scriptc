// Compatibility entry for the scriptc-targeted React port.
// Provides the default export and public type aliases expected by @gpuix/react.
import * as ReactClient from "./src/ReactClient";

export * from "./src/ReactClient";
export type ReactNode = any;
export type ReactElement = any;
export type Key = string | number;

const React = Object.assign({}, ReactClient);
export default React;
