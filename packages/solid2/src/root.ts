import { createComponent, createContext, useContext, type Element as SolidElement } from "../vendor/solid-js/solid.js"
import type { EventPayload } from "@ts-pan/native"
import {
  createMutationQueue,
  type EventHandlerMap,
  createRendererState,
  unregisterEventHandlers,
} from "@ts-pan/native/host"
import type {
  NativeRenderer,
  RendererRootBinding,
  RootEventHandlers,
} from "@ts-pan/native/host"
import { HostRoot, removeHostNode } from "./host.js"
import { universalRender } from "./universal.js"

export interface PanContextValue {
  renderer: NativeRenderer
  subscribeSelection(callback: (text: string | null) => void): () => void
}

export const PanContext = createContext<PanContextValue | null>(null)

export function usePan(): PanContextValue | undefined {
  return useContext(PanContext) ?? undefined
}

export function usePanRequired(): NativeRenderer {
  const value = usePan()
  if (!value) throw new Error("usePanRequired must be used inside a PAN root")
  return value.renderer
}

export interface Root {
  render(code: () => SolidElement): void
  flush(): void
  flushSync<Value>(fn: () => Value): Value
  dispatch(event: EventPayload): boolean
  unmount(): void
}

export function createRoot(
  renderer: NativeRenderer,
  rootHandlers: RootEventHandlers = {}
): Root {
  const state = createRendererState(renderer)
  let eventHandlers: EventHandlerMap | undefined
  let container: HostRoot
  const mutations = createMutationQueue(renderer, (ids) => {
    if (eventHandlers) for (const id of ids) unregisterEventHandlers(eventHandlers, id)
  }, (flush) => {
    queueMicrotask(() => {
      try {
        flush()
      } catch (error) {
        rootHandlers.onUncaughtError?.(
          error instanceof Error ? error : new Error(String(error)),
          {}
        )
      }
    })
  })
  let binding: RendererRootBinding | undefined
  let dispose: (() => void) | undefined
  const selectionListeners = new Set<(text: string | null) => void>()
  const onSelectionChange = (event: EventPayload, currentRenderer: NativeRenderer) => {
    rootHandlers.onSelectionChange?.(event, currentRenderer)
    for (const listener of selectionListeners) listener(event.value ?? null)
  }
  const syncSelection = () => {
    if (!binding) return
    renderer.setWindowSelectionChange?.(
      Boolean(rootHandlers.onSelectionChange) || selectionListeners.size > 0,
      binding.windowSelectionEventId
    )
  }

  const attach = () => {
    binding = state.attach({
      onWindowKeyDown: rootHandlers.onKeyDown,
      onWindowKeyUp: rootHandlers.onKeyUp,
      onSelectionChange,
      tabNavigation: rootHandlers.tabNavigation,
      onEvent: rootHandlers.onEvent,
    })
    eventHandlers = binding.eventHandlers
    container = new HostRoot({
      mutations,
      nativeRenderer: renderer,
      eventHandlers,
      allocateId: () => ++state.ids.nextElementId,
    })
    renderer.setWindowKeyEvents?.(
      // Always on: the Tab and Escape defaults run on the window event.
      true,
      Boolean(rootHandlers.onKeyUp),
      binding.windowKeyEventId
    )
    // Sent on every attach, so a remount without the option restores the default.
    mutations.setKeyboardFocusDim(rootHandlers.keyboardFocusDim !== false)
    syncSelection()
  }

  const detach = () => {
    if (!binding?.detach()) return
    renderer.setWindowKeyEvents?.(false, false, binding.windowKeyEventId)
    renderer.setWindowSelectionChange?.(false, binding.windowSelectionEventId)
    binding = undefined
  }

  attach()
  const flush = () => mutations.flushMutations()
  const clear = () => {
    dispose?.()
    dispose = undefined
    const mounted = container.children.at(0)
    if (mounted) removeHostNode(container, mounted)
    flush()
    eventHandlers?.clear()
  }

  return {
    render(code) {
      if (dispose) {
        clear()
        detach()
        attach()
      }
      dispose = universalRender(
        () => createComponent(PanContext, {
          value: {
            renderer,
            subscribeSelection(callback) {
              selectionListeners.add(callback)
              callback(renderer.getSelectedText?.() ?? null)
              syncSelection()
              return () => {
                selectionListeners.delete(callback)
                syncSelection()
              }
            },
          },
          get children() {
            return code()
          },
        }),
        container
      )
      flush()
    },
    flush,
    flushSync(fn) {
      try {
        return fn()
      } finally {
        flush()
      }
    },
    dispatch(event) {
      try {
        return state.dispatch(event)
      } finally {
        flush()
      }
    },
    unmount() {
      clear()
      detach()
    },
  }
}
