/** Minimal typed surface of the vendored Solid 2.0 store utils used by PAN. */
export declare function omit<T extends object, K extends readonly (keyof T)[]>(
  props: T,
  ...keys: K
): Omit<T, K[number]>

export declare function merge(...sources: unknown[]): Record<string, unknown>
