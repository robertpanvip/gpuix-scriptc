/** Headless Base UI-shaped Dialog over a full-window PAN anchored layer. */

import {
  createComponent,
  createContext,
  createSignal,
  omit,
  useContext,
} from "#solid"
import type { JSX } from "../jsx-runtime.js"
import type { EventPayload } from "@ts-pan/native"
import { resolveFocusTarget } from "@ts-pan/native/host"
import type { FocusTarget, HostProps, KeyEvent } from "@ts-pan/native/host"
import type { HostElement } from "../host.ts"
import { jsx } from "../jsx-runtime.js"
import { usePanRequired } from "../root.js"
import { buttonProps } from "./button.js"
import { pickProps, Show, withGetters } from "./props.js"
import { DismissableLayer, renderSlot } from "./floating.js"

interface DialogState {
  open(): boolean
  modal(): boolean
  setOpen(open: boolean): void
  pointerDismissal(): boolean
  trigger: { current: HostElement | null }
}

const DialogContext = createContext(null as DialogState | null)
function context(name: string): DialogState {
  const value = useContext(DialogContext)
  if (!value) throw new Error(`${name} must be used inside Dialog`)
  return value
}

export interface DialogProps {
  children?: JSX.Element
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Default true: blocks the page behind, keeps Tab inside the popup. */
  modal?: boolean
  /** Keep the dialog open when the backdrop is pressed. */
  disablePointerDismissal?: boolean
}

export function Dialog(props: DialogProps): JSX.Element {
  const [internalOpen, setInternalOpen] = createSignal(props.defaultOpen ?? false)
  const open = () => props.open === undefined ? internalOpen() : props.open
  const state: DialogState = {
    open,
    modal: () => props.modal ?? true,
    pointerDismissal: () => !props.disablePointerDismissal,
    trigger: { current: null },
    setOpen(next) {
      const previous = open()
      if (previous === next) return
      if (props.open === undefined) setInternalOpen(next)
      props.onOpenChange?.(next)
    },
  }
  return createComponent(DialogContext, {
    value: state,
    get children() { return props.children },
  })
}

export interface DialogTriggerProps extends HostProps {
  children?: JSX.Element
  asChild?: boolean
  ref?: (element: HostElement) => void
}

export function DialogTrigger(props: DialogTriggerProps): JSX.Element {
  const state = context("DialogTrigger")
  const button = buttonProps({
    get tabIndex() { return props.tabIndex },
    onKeyDown: (event) => props.onKeyDown?.(event),
    onKeyUp: (event) => props.onKeyUp?.(event),
    onClick(event) {
      props.onClick?.(event)
      state.setOpen(true)
    },
  })
  return renderSlot({
    asChild: props.asChild,
    children: props.children,
    props: withGetters(
      {
        ...props,
        ...button,
        ref(element: HostElement) {
          state.trigger.current = element
          props.ref?.(element)
        },
      },
      {
        "aria-expanded": () => state.open(),
        tabIndex: () => button.tabIndex,
      }
    ),
    defaultTabIndex: 0,
  })
}

export interface DialogPortalProps extends HostProps {
  children?: JSX.Element
}

/**
 * A full-window layer painted after the page, so it covers `<virtual-list>`
 * and everything else. Mounted only while the dialog is open.
 */
export function DialogPortal(props: DialogPortalProps): JSX.Element {
  const state = context("DialogPortal")
  return Show({
    get when() { return state.open() },
    keyed: true,
    get children() {
      return jsx("anchored", withGetters({ ...props, fill: "window", deferred: true, priority: 0 }, { occlude: () => { return state.modal() }, style: () => {
          return {
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            // Explicit transparent: the Backdrop paints the dim, not the layer.
            backgroundColor: "transparent",
            ...props.style,
            pointerEvents: state.modal() ? props.style?.pointerEvents : "none",
          }
        }, children: () => { return props.children } }) as Record<string, unknown>)
    },
  } as Record<string, unknown>)
}

export interface DialogBackdropProps extends HostProps {
  children?: JSX.Element
}

/** Covers the window behind the popup. A press on it closes the dialog. */
export function DialogBackdrop(props: DialogBackdropProps): JSX.Element {
  const state = context("DialogBackdrop")
  return jsx("div", withGetters({ ...props, onMouseDown(event: EventPayload) {
      props.onMouseDown?.(event)
      if (state.pointerDismissal()) state.setOpen(false)
    } }, { style: () => {
      return { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, ...props.style }
    } }) as Record<string, unknown>)
}

export interface DialogPopupProps extends HostProps {
  children?: JSX.Element
  ref?: (element: HostElement) => void
  /** Focus on open. Default: the popup itself, so the first Tab enters it. */
  initialFocus?: FocusTarget<HostElement>
  /** Focus on close. Default: the trigger, else the element focused before open. */
  finalFocus?: FocusTarget<HostElement>
}

/** The dialog surface. Moves focus in on open and back out on close. */
export function DialogPopup(allProps: DialogPopupProps): JSX.Element {
  const focus = pickProps(allProps, ["initialFocus", "finalFocus"] as const)
  const props = omit(allProps, "initialFocus", "finalFocus")
  const state = context("DialogPopup")
  const renderer = usePanRequired()
  let popup: HostElement | null = null
  return Show({
    get when() { return state.open() },
    keyed: true,
    get children() {
      return createComponent(DismissableLayer, {
        onEscapeKeyDown: () => state.setOpen(false),
        initialFocus: () => resolveFocusTarget(focus.initialFocus, () => popup?.id ?? null),
        finalFocus: (previous) =>
          resolveFocusTarget(focus.finalFocus, () => state.trigger.current?.id ?? previous),
        get children() {
          return jsx("div", withGetters({ ...props, ref(element: HostElement) {
              popup = element
              props.ref?.(element)
            }, onKeyDown(event: KeyEvent) {
              props.onKeyDown?.(event)
              if (!state.modal() || event.key !== "tab" || event.defaultPrevented || !popup) return
              event.preventDefault()
              if (event.modifiers?.shift) renderer.focusPreviousWithin?.(popup.id)
              else renderer.focusNextWithin?.(popup.id)
            } }, { role: () => { return props.role ?? "dialog" }, tabIndex: () => { return props.tabIndex ?? -1 }, style: () => { return { pointerEvents: "auto", keyboardFocusDim: false, ...props.style } } }) as Record<string, unknown>)
        },
      })
    },
  })
}

export function DialogTitle(props: HostProps & { children?: JSX.Element }): JSX.Element {
  return jsx("div", { role: "heading", "aria-level": 2, ...props })
}

export function DialogDescription(props: HostProps & { children?: JSX.Element }): JSX.Element {
  return jsx("div", props as Record<string, unknown>)
}

export interface DialogCloseProps extends HostProps {
  children?: JSX.Element
  asChild?: boolean
}

export function DialogClose(props: DialogCloseProps): JSX.Element {
  const state = context("DialogClose")
  const button = buttonProps({
    get tabIndex() { return props.tabIndex },
    onKeyDown: (event) => props.onKeyDown?.(event),
    onKeyUp: (event) => props.onKeyUp?.(event),
    onClick(event) {
      props.onClick?.(event)
      state.setOpen(false)
    },
  })
  return renderSlot({
    asChild: props.asChild,
    children: props.children,
    props: withGetters({ ...props, ...button }, { tabIndex: () => button.tabIndex }),
    defaultTabIndex: 0,
  })
}

export {
  Dialog as Root,
  DialogBackdrop as Backdrop,
  DialogClose as Close,
  DialogDescription as Description,
  DialogPopup as Popup,
  DialogPortal as Portal,
  DialogTitle as Title,
  DialogTrigger as Trigger,
}
