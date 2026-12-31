import type { JSX } from "solid-js"
import { PanRenderer, type WindowOptions } from "@ts-pan/native"
import type { NativeRenderer, RootEventHandlers } from "@ts-pan/native/host"
import {
  createNativeRenderer,
  installBrowserAutomation,
  startFrameLoop,
  type FrameLoop,
} from "@ts-pan/native/runtime"
import { createRoot, type Root } from "./root.js"

const RENDER_HOST = Symbol.for("@ts-pan/solid1/render-host")

interface RenderSlot {
  renderer?: NativeRenderer
  root?: Root
  loop?: FrameLoop
}

export interface RenderOptions extends WindowOptions, RootEventHandlers {
  renderer?: NativeRenderer
  debugFrameOverlay?: "hidden" | "minimal" | "full"
}

export function createRenderer(
  onEvent?: (event: import("@ts-pan/native").EventPayload) => void
): PanRenderer {
  return createNativeRenderer({
    onEvent,
    onError: (error) => console.error("[pan-solid] native event error", error),
  })
}

function slot(): RenderSlot {
  const global = globalThis as typeof globalThis & { [RENDER_HOST]?: RenderSlot }
  return global[RENDER_HOST] ??= {}
}

/** Mount Solid. Later calls under `bun --hot` remount on the same window. */
export function render(code: () => JSX.Element, options: RenderOptions = {}): Root {
  const {
    renderer: injected,
    debugFrameOverlay,
    onEvent,
    onKeyDown,
    onKeyUp,
    onSelectionChange,
    tabNavigation,
    keyboardFocusDim,
    onUncaughtError,
    ...windowOptions
  } = options
  const host = slot()
  if (!host.renderer) {
    host.renderer = injected ?? createNativeRenderer({
      onError(error) {
        onUncaughtError?.(
          error instanceof Error ? error : new Error(String(error)),
          {}
        )
      },
    })
    if (!injected && host.renderer instanceof PanRenderer) {
      host.renderer.init(windowOptions)
    }
  }
  host.root?.unmount()
  host.root = createRoot(host.renderer, {
    onEvent,
    onKeyDown,
    onKeyUp,
    onSelectionChange,
    tabNavigation,
    keyboardFocusDim,
    onUncaughtError,
  })
  if (!injected && host.renderer instanceof PanRenderer && !host.loop) {
    host.loop = startFrameLoop(host.renderer, {
      onTerminated: () => {
        if (typeof process !== "undefined") process.exit(0)
      },
      onError: (error) => console.error("[pan-solid] frame error", error),
    })
  }
  if (
    typeof window !== "undefined" &&
    host.renderer instanceof PanRenderer &&
    !Reflect.has(globalThis, "pan")
  ) {
    Reflect.set(globalThis, "pan", installBrowserAutomation(host.renderer))
  }
  if (debugFrameOverlay) host.renderer.setDebugFrameOverlay?.(debugFrameOverlay)
  host.root.render(code)
  return host.root
}

export function resetRender(): void {
  const global = globalThis as typeof globalThis & { [RENDER_HOST]?: RenderSlot }
  const host = global[RENDER_HOST]
  host?.loop?.stop()
  host?.root?.unmount()
  delete global[RENDER_HOST]
}
