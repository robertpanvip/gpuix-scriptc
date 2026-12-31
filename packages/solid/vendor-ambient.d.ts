/**
 * Type surface for the vendored Solid 2.0 runtime.
 *
 * At runtime `@ts-pan/solid` imports its vendored Solid implementation through
 * `package.json` "imports" (#solid -> ./vendor/.../*.ts), so the shipped
 * package contains TypeScript only — no JavaScript. TypeScript resolves those
 * same `#` specifiers to the upstream `.d.ts` declarations via the
 * `@ts-pan/solid-types/*` paths in tsconfig, keeping every public signature
 * (generics, overloads, type-only exports) exact and strict.
 *
 * This file is referenced from every emitted dist module via a triple-slash
 * reference so consumers get the same typings without configuring anything.
 */
declare module "#solid" {
  export * from "@ts-pan/solid-types/core"
}

declare module "#solid/internal" {
  export * from "@ts-pan/solid-types/internal"
}

declare module "#solid-signals" {
  export * from "@ts-pan/solid-types/signals"
}

declare module "#solid-universal" {
  export * from "@ts-pan/solid-types/universal"
}

declare module "#solid-store-utils" {
  export * from "@ts-pan/solid-types/store-utils"
}

/** Direct binding to the plain `createSignal` function (no barrel re-export,
 *  no hydration `let` slot), used by `@ts-pan/solid/solid-runtime`. */
declare module "#solid-signals-runtime" {
  export function createSignal<T>(
    value: T
  ): [() => T, (next: T | ((prev: T) => T)) => T]
}

/** Concrete, non-generic surface of the vendored `@solidjs/universal`
 *  implementation. The upstream `Renderer` declaration claims a `NodeType`
 *  return for `insert` even though production returns `void`; declaring the
 *  real shape here removes the need for `any` or unchecked casts. */
declare module "#solid-universal-impl" {
  export interface PanRenderer {
    effect: (fn: () => unknown, effectFn: (value: unknown, prev?: unknown) => void, options?: unknown) => void
    memo: (fn: () => unknown, equal?: boolean) => () => unknown
    createComponent: <P>(component: (props: P) => unknown, props: unknown) => unknown
    createTextNode: (value: string) => unknown
    insertNode: (parent: unknown, node: unknown, anchor?: unknown) => void
    insert: (parent: unknown, accessor: unknown, marker?: unknown, initial?: unknown, options?: unknown) => void
    spread: (node: unknown, props: unknown, skipChildren?: unknown, options?: unknown) => void
    setProp: (node: unknown, name: string, value: unknown, prev?: unknown) => unknown
    mergeProps: (...sources: unknown[]) => unknown
    applyRef: (r: unknown, element: unknown) => void
    ref: (fn: unknown, element: unknown) => void
  }
  export function createRenderer(options: unknown): PanRenderer
}
