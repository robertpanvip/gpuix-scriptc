// scriptc compilation entry for @ts-pan/react.
// Uses the sibling tsconfig.json to bind static React (vendor/react-ts) and
// the native FFI backend (packages/native/js/ffi.ts).
//
// Scope: the native renderer path (reconciler + render loop + FFI host
// config). The component kit still targets the npm runtime through the
// package's `import` condition; it is compiled into scriptc programs
// separately once its props/aria patterns are ported to scriptc's
// destructuring subset.
export {
  createRoot,
  flushSync,
  createRenderer,
  startFrameLoop,
  render,
  resetRender,
  enableAutomation,
  installRuntimeErrorHandlers,
} from "../src/reconciler/renderer.ts";
export type { Root, FrameLoop, RenderOptions } from "../src/reconciler/renderer.ts";
export { createPortal } from "../src/reconciler/portal.ts";
