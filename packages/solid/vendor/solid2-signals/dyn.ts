// @ts-nocheck
/**
 * Dynamic-access helpers for the vendored Solid 2.0 runtime (upstream JS,
 * ported to TypeScript without changing its semantics).
 *
 * ScriptC 0.6.1's TypeScript mode rejects property reads, method calls and
 * compound updates on values inferred as `unknown` (SC1090 / SC1045 / SC2009),
 * while its JavaScript mode allowed them. Funnelling those dynamic operations
 * through typed helper signatures keeps the exact upstream runtime behaviour
 * and lets the whole vendored tree compile statically as TypeScript.
 *
 * Only pure reads and in-place collection mutations belong here. Assigning a
 * property on an `unknown` argument inside a helper does NOT write back under
 * ScriptC's checked-dynamic passing convention — those updates must be written
 * directly at the call site.
 */
export function dynLen(x: unknown): number {
  return (x as unknown[]).length
}
export function dynPush(arr: unknown, value: unknown): void {
  ;(arr as unknown[]).push(value)
}
export function dynHas(set: unknown, value: unknown): boolean {
  return (set as Set<unknown>).has(value)
}
export function dynGet(obj: unknown, key: unknown): unknown {
  return (obj as Record<string, unknown>)[key]
}
export function dynAdd(set: unknown, value: unknown): void {
  ;(set as Set<unknown>).add(value)
}
