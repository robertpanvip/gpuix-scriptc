/// Local JSX runtime types for @ts-pan/react. No dependency on npm `react`.
export interface JsxReactElement<P = unknown, T = unknown> {
  type: T
  props: P
  key: string | number | null
  ref: ((instance: unknown | null) => void) | { current: unknown | null } | null
}

export function jsx(type: unknown, props: unknown, key?: unknown): JsxReactElement
export function jsxs(type: unknown, props: unknown, key?: unknown): JsxReactElement
export function jsxDEV(type: unknown, props: unknown, key?: unknown): JsxReactElement
export const Fragment: symbol
