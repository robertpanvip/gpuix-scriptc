/**
 * Entry-side `solid-js` surface emitted as `@ts-pan/solid/solid-runtime`.
 *
 * Generated Solid 2.0 TSX output imports primitives from a module named
 * `solid-js`; mapping that specifier to this file makes the compiled entry
 * share the exact same vendored `#solid` signals instance as `@ts-pan/solid`,
 * with no JavaScript and no duplicate reactivity graph.
 */
import { createSignal as _createSignal } from "#solid-signals-runtime"
import { createEffect, createMemo, onCleanup, untrack } from "#solid"
export function createSignal<T>(
  value: T
): [() => T, (next: T | ((prev: T) => T)) => T] {
  return _createSignal(value)
}
export { createEffect, createMemo, onCleanup, untrack }
