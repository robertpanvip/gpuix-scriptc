import { useContext, createContext } from "react"
import type { NativeRenderer } from "../types/host.js"

export interface PanContextValue {
  renderer: NativeRenderer | null
}

export const PanContext = createContext<PanContextValue>({
  renderer: null,
})

/**
 * Access the PAN renderer from within a component
 */
export function usePan(): PanContextValue {
  return useContext(PanContext)
}

/**
 * Access the PAN renderer, throwing if not available
 */
export function usePanRequired(): NativeRenderer {
  const { renderer } = usePan()
  if (!renderer) {
    throw new Error("usePanRequired must be used within a PanProvider")
  }
  return renderer
}
