import { createElement, type ReactNode } from "react"
import { PanRenderer } from "@ts-pan/native"
import type { EventPayload, WindowOptions } from "@ts-pan/native"
import { App as AutomationApp } from "@ts-pan/native/automation"
import {
  createNativeRenderer,
  enableAutomation as enableNativeAutomation,
  installBrowserAutomation as installNativeBrowserAutomation,
  startFrameLoop as startNativeFrameLoop,
} from "@ts-pan/native/runtime"
import { createRoot, flushSync, type Root } from "./reconciler.js"
import type {
  DebugFrameOverlayMode,
  NativeRenderer,
  WindowKeyEventHandlers,
} from "../types/host.js"
import type { LiveAutomationRenderer } from "@ts-pan/native/automation"

export { createRoot, flushSync, reconciler } from "./reconciler.js"
export type { Root } from "./reconciler.js"


type RuntimeErrorHandlers = {
  uncaughtException: (error: Error) => void
  unhandledRejection: (reason: Error | string) => void
}

function runtimeErrorHandlers(): RuntimeErrorHandlers | undefined {
  return globalThis.__panRuntimeErrorHandlers
}

/** Keep bun alive after an uncaught throw. A dead process stops AppKit pumps. */
export function installRuntimeErrorHandlers(): void {
  if (typeof process === "undefined" || runtimeErrorHandlers()) return
  const handlers: RuntimeErrorHandlers = {
    uncaughtException: scheduleRuntimeError,
    unhandledRejection: (reason) => {
      scheduleRuntimeError(thrownToError(reason))
    },
  }
  process.on("uncaughtException", handlers.uncaughtException)
  process.on("unhandledRejection", handlers.unhandledRejection)
  globalThis.__panRuntimeErrorHandlers = handlers
}

function uninstallRuntimeErrorHandlers(): void {
  if (typeof process === "undefined") return
  const handlers = runtimeErrorHandlers()
  if (!handlers) return
  process.off("uncaughtException", handlers.uncaughtException)
  process.off("unhandledRejection", handlers.unhandledRejection)
  globalThis.__panRuntimeErrorHandlers = undefined
}

export function createRenderer(
  onEvent?: (event: import("@ts-pan/native").EventPayload) => void
): PanRenderer {
  return createNativeRenderer({
    onEvent,
    onError: (error) => {
      scheduleRuntimeError(thrownToError(error))
    },
  })
}

/** ~125fps. Above any common display refresh rate, so frames are never the
 *  bottleneck, while still leaving the Node event loop almost entirely idle. */
export interface FrameLoop {
  stop: () => void
}

export const enableAutomation: (renderer: LiveAutomationRenderer) => void =
  enableNativeAutomation

/**
 * Drive GPUI until the last window closes, then run `onTerminated`.
 *
 * macOS pumps AppKit on display-link wakes, with a 100 ms fallback while occluded.
 * Explicit `frameMs` uses timer polling instead, as Windows and Linux do.
 * The pump never blocks JavaScript I/O and keeps running after a tick throws.
 */
export function startFrameLoop(
  renderer: Parameters<typeof startNativeFrameLoop>[0],
  options: { frameMs?: number; onTerminated?: () => void } = {}
): FrameLoop {
  return startNativeFrameLoop(renderer, {
    ...options,
    onError: (error) => scheduleRuntimeError(thrownToError(error)),
  })
}

declare global {
  var pan: AutomationApp | undefined
  var __panRuntimeErrorHandlers: RuntimeErrorHandlers | undefined
  var __panRenderHost: RenderSlot | undefined
}

export function installBrowserAutomation(
  renderer: LiveAutomationRenderer
): AutomationApp {
  const existing = globalThis.pan
  if (existing instanceof AutomationApp) return existing

  const automation = installNativeBrowserAutomation(renderer)
  globalThis.pan = automation
  return automation
}

type RenderSlot = {
  renderer?: NativeRenderer
  root?: Root
  loop?: FrameLoop
  lastNode?: ReactNode
  lastOptions?: RenderOptions
  overlayShown?: boolean
}

function formatRuntimeError(
  thrown: Error | string,
  componentStack?: string,
): { message: string; stack: string } {
  let message: string
  let stack: string
  if (thrown instanceof Error) {
    message = thrown.message || thrown.name
    stack = thrown.stack ?? `${thrown.name}: ${thrown.message}`
  } else {
    message = thrown
    stack = thrown
  }
  if (!message) message = "Unknown error"
  const extra = componentStack?.trim()
  if (extra && !stack.includes(extra)) stack = `${stack}\n${extra}`
  if (!stack.includes(message)) stack = `${message}\n${stack}`
  return { message, stack }
}

function thrownToError(thrown: unknown): Error | string {
  if (thrown instanceof Error) return thrown
  if (typeof thrown === "string") return thrown
  try {
    return String(thrown)
  } catch {
    return "Unknown error"
  }
}

const OVERLAY_MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"

function overlayStackLines(error: { message: string; stack: string }): string[] {
  const lines = error.stack.length === 0 ? [error.message] : error.stack.split("\n")
  const frames = lines.flatMap((line) => {
    const trimmed = line.trim()
    if (trimmed.length === 0) return []
    if (trimmed === error.message) return []
    if (trimmed === `Error: ${error.message}`) return []
    if (/^at\s/.test(line)) return [`    ${line}`]
    return [line]
  })
  return frames.length > 0 ? frames : [error.message]
}

function runtimeErrorOverlay(
  error: { message: string; stack: string },
  onReload: () => void,
): ReactNode {
  const lines = overlayStackLines(error)
  return createElement(
    "div",
    {
      testId: "runtime-error-overlay",
      style: {
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        padding: 32,
        paddingBottom: 40,
        gap: 20,
        backgroundColor: "#000000e6",
        pointerEvents: "auto",
      },
    },
    createElement(
      "text",
      {
        style: {
          fontSize: 32,
          fontWeight: 700,
          color: "#e83b46",
          flexShrink: 0,
        },
      },
      "Uncaught runtime errors:",
    ),
    createElement(
      "div",
      {
        testId: "runtime-error-stack",
        style: {
          display: "flex",
          flexDirection: "column",
          flexGrow: 0,
          flexShrink: 1,
          minHeight: 0,
          overflowY: "scroll",
          padding: 16,
          paddingBottom: 24,
          backgroundColor: "#ce11261a",
          borderRadius: 4,
          gap: 4,
        },
      },
      createElement(
        "text",
        {
          style: {
            fontSize: 20,
            fontWeight: 700,
            color: "#e83b46",
            marginBottom: 12,
            flexShrink: 0,
          },
        },
        error.message,
      ),
      ...lines.map((line) =>
        createElement(
          "text",
          {
            style: {
              fontSize: 13,
              lineHeight: 20,
              color: "#fccfcf",
              fontFamily: OVERLAY_MONO,
              whiteSpace: "nowrap",
            },
          },
          line,
        ),
      ),
    ),
    createElement(
      "div",
      {
        testId: "runtime-error-reload",
        onClick: onReload,
        style: {
          alignSelf: "flex-start",
          padding: 10,
          paddingLeft: 16,
          paddingRight: 16,
          borderRadius: 4,
          backgroundColor: "#e83b46",
          hover: { backgroundColor: "#c92a34" },
        },
      },
      createElement(
        "text",
        { style: { fontSize: 14, fontWeight: 700, color: "#ffffff" } },
        "Reload",
      ),
    ),
  )
}

function mountRoot(args: {
  slot: RenderSlot
  node: ReactNode
  options: RenderOptions
}): Root {
  const { slot, node, options } = args
  const { onEvent, onKeyDown, onKeyUp, onSelectionChange, tabNavigation, keyboardFocusDim } =
    options
  const host = slot.renderer
  if (!host) throw new Error("PAN renderer is not initialized")
  if (slot.root) slot.root.unmount()
  const root = createRoot(host, {
    onEvent,
    onKeyDown,
    onKeyUp,
    onSelectionChange,
    tabNavigation,
    keyboardFocusDim,
    onUncaughtError: (error, errorInfo) => {
      scheduleRuntimeError(error, errorInfo.componentStack)
    },
  })
  slot.root = root
  slot.overlayShown = false
  flushSync(() => {
    root.render(node)
  })
  return root
}

function reloadApp(slot: RenderSlot): void {
  if (slot.lastNode === undefined) return
  mountRoot({ slot, node: slot.lastNode, options: slot.lastOptions ?? {} })
}

function showRuntimeError(error: Error | string, componentStack?: string): void {
  const formatted = formatRuntimeError(error, componentStack)
  console.error("[pan] runtime error:", formatted.stack)
  const slot = globalThis.__panRenderHost
  if (!slot?.root || slot.overlayShown) return
  slot.overlayShown = true
  try {
    mountRoot({
      slot,
      node: runtimeErrorOverlay(formatted, () => reloadApp(slot)),
      options: slot.lastOptions ?? {},
    })
    slot.overlayShown = true
  } catch (overlayError) {
    slot.overlayShown = false
    console.error("[pan] failed to show runtime error overlay:", overlayError)
  }
}

function scheduleRuntimeError(error: Error | string, componentStack?: string): void {
  const slot = globalThis.__panRenderHost
  if (!slot?.root) return
  const failedRoot = slot.root
  queueMicrotask(() => {
    const current = globalThis.__panRenderHost
    if (!current?.root || current.root !== failedRoot) return
    showRuntimeError(thrownToError(error), componentStack)
  })
}

function renderSlot(): RenderSlot {
  const existing = globalThis.__panRenderHost
  if (existing) {
    return existing
  }
  const created: RenderSlot = {}
  globalThis.__panRenderHost = created
  return created
}

export interface RenderOptions extends WindowOptions, WindowKeyEventHandlers {
  onEvent?: (event: EventPayload) => void
  renderer?: NativeRenderer
  /** GPUI scene overlay. Does not go through React or layout. */
  debugFrameOverlay?: DebugFrameOverlayMode
}

export function resetRender(): void {
  const slot = globalThis.__panRenderHost
  slot?.loop?.stop()
  slot?.root?.unmount()
  const automation = globalThis.pan
  void automation?.close()
  globalThis.pan = undefined
  globalThis.__panRenderHost = undefined
  uninstallRuntimeErrorHandlers()
}

/** Mount the app. Under `bun --hot`, later calls remount on the same native window. */
export function render(node: ReactNode, options: RenderOptions = {}): Root {
  const {
    onEvent,
    onKeyDown,
    onKeyUp,
    onSelectionChange,
    tabNavigation,
    keyboardFocusDim,
    renderer: injected,
    debugFrameOverlay,
    ...windowOptions
  } = options
  const slot = renderSlot()
  const remount = slot.root != null
  if (!slot.renderer) {
    if (injected) {
      slot.renderer = injected
    } else {
      const renderer = createRenderer()
      renderer.init(windowOptions)
      slot.renderer = renderer
      console.log("[pan] created native window")
    }
  }
  const host = slot.renderer
  if (!host) {
    throw new Error("PAN renderer is not initialized")
  }
  installRuntimeErrorHandlers()
  if (!injected && host instanceof PanRenderer && !slot.loop) {
    slot.loop = startFrameLoop(host, {
      onTerminated: () => {
        if (typeof process !== "undefined") process.exit(0)
      },
    })
  }
  if (
    typeof window !== "undefined" &&
    host instanceof PanRenderer &&
    globalThis.pan === undefined
  ) {
    installBrowserAutomation(host as unknown as LiveAutomationRenderer)
  }
  if (debugFrameOverlay) {
    ;(host as { setDebugFrameOverlay?: (mode: DebugFrameOverlayMode) => void })
      .setDebugFrameOverlay?.(debugFrameOverlay)
  }
  if (slot.root) {
    console.log("[pan] remount: unmount previous tree")
  }
  slot.lastNode = node
  slot.lastOptions = {
    onEvent,
    onKeyDown,
    onKeyUp,
    onSelectionChange,
    tabNavigation,
    keyboardFocusDim,
  }
  const root = mountRoot({ slot, node, options: slot.lastOptions })
  console.log(remount ? "[pan] remount complete" : "[pan] mount complete")
  return root
}
