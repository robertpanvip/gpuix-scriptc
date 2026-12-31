/// PAN JSX dev-runtime types — mirrors jsx-runtime.d.ts for development builds.
/// All runtime exports come from the statically compiled vendor JSX runtime.

import type { JsxReactElement } from "./vendor-jsx"
import type {
  AnchoredProps,
  CodeProps,
  DiffProps,
  ImgProps,
  InputProps,
  MarkdownProps,
  Props,
  SvgProps,
  TextareaProps,
  VirtualListProps,
} from "./dist/types/host"

export { jsxDEV, jsxDEV as jsx, jsxDEV as jsxs, Fragment } from "./vendor-jsx"

export namespace JSX {
  type ElementType =
    | keyof IntrinsicElements
    | ((props: never) => unknown)
    | { new (...args: never[]): ElementClass }
  type Element = JsxReactElement
  type ElementClass = { render(): JsxReactElement | null }
  type ElementAttributesProperty = { props: {} }
  type ElementChildrenAttribute = { children: {} }
  type IntrinsicAttributes = { key?: string | number | bigint | null }
  type IntrinsicClassAttributes<T> = {
    ref?: T | ((instance: T | null) => void) | null
  }

  interface IntrinsicElements {
    div: Props
    text: Props
    img: ImgProps
    svg: SvgProps
    canvas: Props
    input: InputProps
    textarea: TextareaProps
    anchored: AnchoredProps
    code: CodeProps
    diff: DiffProps
    markdown: MarkdownProps
    "virtual-list": VirtualListProps
  }
}
