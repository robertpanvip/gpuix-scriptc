import type { Key, ReactElement, Ref } from "react"
import type { EventPayload } from "@ts-pan/native"
import type {
  ElementIdAllocator,
  ElementType,
  EventHandlerMap,
  HostProps,
  ImagePixelsOptions,
  InputProps as NativeInputProps,
  TextareaProps as NativeTextareaProps,
  ImgProps as NativeImgProps,
  SvgProps as NativeSvgProps,
  CodeProps as NativeCodeProps,
  DiffProps as NativeDiffProps,
  MarkdownProps as NativeMarkdownProps,
  AnchoredProps as NativeAnchoredProps,
  MutationRenderer,
  NativeRenderer,
  RootEventHandlers,
  WindowKeyEventHandlers,
} from "@ts-pan/native/host"

export * from "@ts-pan/native/host"

// Component-kit children are concrete elements or element arrays. React's
// public ReactNode now uses a locally declared ReactIterable (no SC9001), but
// its recursive iterator method still lowers to a checked-dynamic `unknown`
// slot inside component props; this concrete union keeps props statically
// laid out.
export type ElementChild = ReactElement | string | number | boolean | null | undefined
export type ElementNode = ElementChild | Array<ElementChild>

/**
 * Native `<anchored>` layout attributes. They are declared on the shared
 * `Props` record so scriptc keeps them in the static host-props layout when
 * JSX props cross into the reconciler; otherwise a conversion to `Props`
 * drops them and the native layer falls back to ordinary flow layout.
 */
export interface AnchoredLayoutProps {
  position?: { x: number; y: number }
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  gap?: number
  anchor?:
    | "topLeft"
    | "topCenter"
    | "topRight"
    | "rightCenter"
    | "bottomRight"
    | "bottomCenter"
    | "bottomLeft"
    | "leftCenter"
  offset?: { x: number; y: number }
  fit?: "switch" | "snap"
  snapMargin?: number
  deferred?: boolean
  priority?: number
  occlude?: boolean
  fill?: "window"
}

export interface Props extends HostProps, AnchoredLayoutProps {
  key?: Key | null
  children?: ElementNode
  ref?: Ref<PublicInstance>
}

export interface InputProps extends NativeInputProps {
  key?: Key | null
  children?: ElementNode
  ref?: Ref<PublicInstance>
}

export interface TextareaProps extends NativeTextareaProps {
  key?: Key | null
  children?: ElementNode
  ref?: Ref<PublicInstance>
}

export interface ImgProps extends NativeImgProps {
  key?: Key | null
  children?: ElementNode
  ref?: Ref<ImgInstance>
}

export interface SvgProps extends NativeSvgProps {
  key?: Key | null
  children?: ElementNode
  ref?: Ref<PublicInstance>
}

export interface CodeProps extends NativeCodeProps {
  key?: Key | null
  children?: ElementNode
  ref?: Ref<PublicInstance>
}

export interface DiffProps extends NativeDiffProps {
  key?: Key | null
  children?: ElementNode
  ref?: Ref<PublicInstance>
}

export interface MarkdownProps extends NativeMarkdownProps {
  key?: Key | null
  children?: ElementNode
  ref?: Ref<PublicInstance>
}

export interface AnchoredProps extends NativeAnchoredProps {
  key?: Key | null
  children?: ElementNode
  ref?: Ref<PublicInstance>
}

export type VirtualListProps = import("@ts-pan/native/host").VirtualListProps & {
  key?: Key | null
  children?: ElementNode
  ref?: Ref<PublicInstance>
}

export interface Container {
  nativeRenderer: NativeRenderer
  renderer: MutationRenderer
  ids: ElementIdAllocator
  eventHandlers: EventHandlerMap
  windowKeyEventHandlers: WindowKeyEventHandlers
  windowKeyEventId: number
  windowSelectionEventId: number
  onEvent?: (event: EventPayload) => void
  /**
   * Set on a portal's container. Its children mount under this element instead
   * of becoming the window's root. The container inherits everything else from
   * the root container it was made from, so both share one mutation queue and
   * one event map.
   */
  portalTarget?: Instance
}

export interface Instance {
  id: number
  type: ElementType
  // HostProps (not Props) breaks the Props -> Ref<PublicInstance> -> Instance
  // -> Props recursion that scriptc cannot lower statically.
  props: HostProps
  scrollIntoView?(): void
  setImage?(bytes: Buffer | Uint8Array): void
  setImagePixels?(
    width: number,
    height: number,
    pixels: Buffer | Uint8Array,
    options?: ImagePixelsOptions,
  ): void
}

export interface ImgInstance extends Instance {
  type: "img"
  setImage(bytes: Buffer | Uint8Array): void
  setImagePixels(
    width: number,
    height: number,
    pixels: Buffer | Uint8Array,
    options?: ImagePixelsOptions,
  ): void
}

export interface TextInstance {
  id: number
  text: string
  parentId: number | null
}

export type PublicInstance = Instance

export interface HostContext {
  isInsideText: boolean
}

export type { ElementIdAllocator, EventHandlerMap, NativeRenderer, RootEventHandlers }
