/** Solid 2.0 removed `splitProps` in favor of `omit`; `pickProps` is the
 * complementary reactive projection used to port 1.x components. */

export function pickProps<T extends object, Keys extends readonly (keyof T)[]>(
  props: T,
  keys: Keys
): Pick<T, Keys[number]> {
  const descriptors: PropertyDescriptorMap = {}
  for (const key of keys) {
    descriptors[key as string] = {
      enumerable: true,
      configurable: true,
      get: () => props[key],
    }
  }
  return Object.defineProperties({}, descriptors) as Pick<T, Keys[number]>
}
