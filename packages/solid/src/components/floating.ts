import { createComponent, createContext, onCleanup, useContext } from "#solid"
import type { JSX } from "../jsx-runtime.js"
import type { EventPayload } from "@ts-pan/native"
import { pushDismissLayer } from "@ts-pan/native/host"
import type { DismissLayer, HostProps, KeyEvent, StyleDesc } from "@ts-pan/native/host"
import { usePanRequired } from "../root.js"
import { isHostElement } from "../host.ts"
import { jsx } from "../jsx-runtime.js"
import { spread } from "../universal.js"
import { withGetters } from "./props.js"

export type FloatingSide = "top" | "right" | "bottom" | "left"
export type FloatingAlign = "start" | "center" | "end"
export type StateStyle<State> = StyleDesc | ((state: State) => StyleDesc)

export interface FloatingContentProps extends HostProps {
  children?: JSX.Element
  side?: FloatingSide
  sideOffset?: number
  align?: FloatingAlign
  alignOffset?: number
  collisionPadding?: number
}

export function resolveStyle<State>(
  style: StateStyle<State> | undefined,
  state: State
): StyleDesc | undefined {
  return typeof style === "function" ? style(state) : style
}

export function mergeStyles(
  base: StyleDesc | undefined,
  override: StyleDesc | undefined
): StyleDesc | undefined {
  if (!base) return override
  if (!override) return base
  return { ...base, ...override }
}

export function floatingRootStyle(style?: StyleDesc): StyleDesc {
  return { display: "flex", position: "relative", alignItems: "start", ...style }
}

const DismissLayerContext = createContext(null as DismissLayer | null)

export interface DismissableLayerProps {
  children?: JSX.Element
  /** Escape reached the window, this layer is on top, and nothing prevented it. */
  onEscapeKeyDown: (event: KeyEvent) => void
  /** Element to focus when the layer opens on top. Null leaves focus. */
  initialFocus?: () => number | null
  /** Element to focus on close. `previous` is the focus from before it opened. */
  finalFocus?: (previous: number | null) => number | null
}

/**
 * Put an open overlay on the window's layer stack while mounted. Escape closes
 * only the top layer. Layers inside this one, such as a Select in a Dialog,
 * are always above it. The stack also moves focus in and out, in stack order.
 */
export function DismissableLayer(props: DismissableLayerProps): JSX.Element {
  const renderer = usePanRequired()
  // Read now: Solid has not created this layer's elements yet.
  const previousFocus = renderer.getFocusedElementId?.() ?? null
  const layer: DismissLayer = {
    parent: useContext(DismissLayerContext) ?? undefined,
    onEscapeKeyDown: (event) => props.onEscapeKeyDown(event),
    initialFocus: () => props.initialFocus?.() ?? null,
    finalFocus: (previous) => props.finalFocus?.(previous) ?? null,
  }
  // Register during render, before children mount: `initialFocus` is only
  // invoked once the layer lands on top, so its target element already exists.
  const pop = pushDismissLayer(renderer, layer, { previousFocus })
  onCleanup(() => pop())
  return createComponent(DismissLayerContext, {
    value: layer,
    get children() { return props.children },
  })
}

export function composeHandlers<Event extends EventPayload>(
  first?: (event: Event) => void,
  second?: (event: Event) => void
) {
  if (!first) return second
  if (!second) return first
  return (event: Event) => {
    first(event)
    second(event)
  }
}

/**
 * Render `props` on a `div`, or spread them onto the single `asChild` element.
 *
 * `defaultTabIndex` makes the part a tab stop, like the `<button>` Base UI
 * renders. An explicit `tabIndex` on the part, then on the child, wins. The
 * child's own handlers run before the part's, like React `asChild`.
 */
/** A `Record<string, unknown>` parameter boundary keeps reactive getters
 *  intact: ScriptC 0.6.1 in TS mode rejects a getter satisfying a fixed
 *  data-property shape on the caller's object literal. */
export function renderSlot(rawArgs: Record<string, unknown>): JSX.Element {
  const args = rawArgs as {
    asChild?: boolean
    children?: JSX.Element
    props: Record<string, unknown>
    defaultTabIndex?: number
  }
  // Descriptors, not a spread, so reactive getters such as `style` stay live.
  const descriptors = Object.getOwnPropertyDescriptors(args.props)
  const tabIndex = descriptors.tabIndex
  const child = args.asChild ? args.children : undefined
  if (args.asChild && !isHostElement(child)) {
    throw new Error("asChild requires one PAN intrinsic element")
  }
  const childTabIndex = isHostElement(child) ? child.props.get("tabIndex") : undefined
  if (args.defaultTabIndex !== undefined || childTabIndex !== undefined) {
    descriptors.tabIndex = {
      enumerable: true,
      configurable: true,
      get: () => (tabIndex?.get ? tabIndex.get() : tabIndex?.value) ??
        childTabIndex ?? args.defaultTabIndex,
    }
  }
  if (!isHostElement(child)) {
    descriptors.children = {
      enumerable: true,
      configurable: true,
      get: () => args.children,
    }
    return jsx("div", Object.defineProperties({}, descriptors))
  }
  for (const [key, descriptor] of Object.entries(descriptors)) {
    const own = child.props.get(key)
    if (!key.startsWith("on") || typeof own !== "function") continue
    const slotHandler = descriptor.value
    if (typeof slotHandler !== "function") continue
    descriptor.value = (event: EventPayload) => {
      own(event)
      slotHandler(event)
    }
  }
  // The child keeps its own children. Without skipChildren, spread would
  // insert `props.children`, which is the child itself.
  delete descriptors.children
  spread(child, Object.defineProperties({}, descriptors), true)
  return child as never
}

export function FloatingLayer(rawProps: Record<string, unknown>): JSX.Element {
  const props = rawProps as FloatingContentProps
  const side = props.side ?? "bottom"
  const align = props.align ?? "start"
  const alignOffset = props.alignOffset ?? 0
  const offset = side === "top" || side === "bottom"
    ? { x: alignOffset, y: 0 }
    : { x: 0, y: alignOffset }
  return jsx("anchored", {
    side,
    align,
    gap: props.sideOffset ?? 0,
    offset,
    fit: "snap",
    snapMargin: props.collisionPadding ?? 8,
    deferred: true,
    priority: 1,
    occlude: props.style?.pointerEvents !== "none",
    get children() {
      return jsx("div", withGetters({ ...props, style: mergeStyles({ backgroundColor: "#1A1A1A" }, props.style) }, { children: () => { return props.children } }) as Record<string, unknown>)
    },
  } as Record<string, unknown>)
}
