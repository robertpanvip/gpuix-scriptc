import { createElement } from "react"
import type { ReactElement } from "react"
import type { ElementNode } from "../types/host.js"

/**
 * Render a context provider without JSX's callable-Provider requirement.
 * On the scriptc path Context.Provider is the context record itself, while on
 * the npm path it is a callable exotic component; `createElement` accepts both.
 */
export function createProviderElement<T, C extends { Provider: unknown }>(
  context: C,
  value: T,
  children?: ElementNode
): ReactElement {
  return createElement(
    context.Provider as Parameters<typeof createElement>[0],
    { value, children } as Parameters<typeof createElement>[1]
  )
}
