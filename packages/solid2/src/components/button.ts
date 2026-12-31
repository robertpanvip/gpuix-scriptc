/** Headless Base UI-shaped Button: a focusable `div` that acts like `<button>`. */

import { omit } from "../../vendor/solid-js/solid.js"
import type { JSX } from "../jsx-runtime.js"
import { pickProps } from "./props.js"
import type { EventPayload } from "@ts-pan/native"
import type { HostProps, KeyEvent } from "@ts-pan/native/host"
import { renderSlot, resolveStyle, type StateStyle } from "./floating.js"

export interface ButtonState {
  disabled: boolean
}

export interface ButtonBehavior {
  disabled?: boolean
  /** Keep a disabled button in the Tab order, for example while it saves. */
  focusableWhenDisabled?: boolean
  onClick?: (event: EventPayload) => void
  onKeyDown?: (event: KeyEvent) => void
  onKeyUp?: (event: KeyEvent) => void
  tabIndex?: number
}

/**
 * Props that make any element act like a `<button>`: a tab stop, `role`, and
 * `onClick` from a press, Enter (on key down) or Space (on key up), like a
 * browser. Reads `behavior` lazily, so a reactive `disabled` stays live.
 * Primitives such as `DialogTrigger` build on it.
 */
export function buttonProps(behavior: ButtonBehavior): Record<string, unknown> {
  const disabled = () => behavior.disabled ?? false
  return {
    role: "button",
    // Unset keeps an `asChild` child's own tabIndex; renderSlot defaults to 0.
    get tabIndex() {
      return disabled() && !behavior.focusableWhenDisabled ? -1 : behavior.tabIndex
    },
    onClick(event: EventPayload) {
      if (!disabled()) behavior.onClick?.(event)
    },
    onKeyDown(event: KeyEvent) {
      behavior.onKeyDown?.(event)
      if (disabled() || event.defaultPrevented) return
      if (event.key === "enter" && !event.isHeld) behavior.onClick?.(event)
      // Space would otherwise scroll or type; it fires on release.
      if (event.key === "space") event.preventDefault()
    },
    onKeyUp(event: KeyEvent) {
      behavior.onKeyUp?.(event)
      if (!disabled() && !event.defaultPrevented && event.key === "space") {
        behavior.onClick?.(event)
      }
    },
  }
}

export interface ButtonProps
  extends Omit<HostProps, "style" | "onClick" | "onKeyDown" | "onKeyUp">, ButtonBehavior {
  children?: JSX.Element
  asChild?: boolean
  style?: StateStyle<ButtonState>
}

export function Button(allProps: ButtonProps): JSX.Element {
  const behaviorKeys = ["disabled", "focusableWhenDisabled", "onClick", "onKeyDown", "onKeyUp", "tabIndex"] as const
  const localKeys = ["asChild", "children", "style"] as const
  const behavior = pickProps(allProps, behaviorKeys)
  const props = omit(allProps, ...behaviorKeys, ...localKeys)
  const button = buttonProps(behavior)
  return renderSlot({
    asChild: allProps.asChild,
    children: allProps.children,
    props: Object.defineProperties(
      { ...props },
      {
        ...Object.getOwnPropertyDescriptors(button),
        style: {
          enumerable: true,
          get: () => resolveStyle(allProps.style, { disabled: behavior.disabled ?? false }),
        },
      }
    ),
    defaultTabIndex: 0,
  })
}
