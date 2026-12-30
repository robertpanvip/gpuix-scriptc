// scriptc compilation entry for @gpuix/react.
// Uses the sibling tsconfig.json to bind static React (vendor/react-ts) and
// the native FFI backend (packages/native/js/ffi.ts).
export {
  createRoot,
  flushSync,
  createRenderer,
  startFrameLoop,
  render,
  resetRender,
  enableAutomation,
  createPortal,
} from "../src/index";
export type { Root, FrameLoop, RenderOptions } from "../src/index";
