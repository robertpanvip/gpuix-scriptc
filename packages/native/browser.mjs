/** Browser entry for the wasm-bindgen GPUI renderer. */
import init, { PanRenderer } from "./wasm/pan-web.js"
import wasmUrl from "./wasm/pan-web_bg.wasm" with { type: "file" }

await init({ module_or_path: wasmUrl })

export { PanRenderer }

/** A browser canvas is never a terminal. */
export function isTerminal() {
  return false
}
