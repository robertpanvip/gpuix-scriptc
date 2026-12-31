/** Solid 2.0 removed `splitProps` in favor of `omit`; `pickProps` is the
 * complementary reactive projection used to port 1.x components. */
import {
  createComponent as SolidCreateComponent,
  For as SolidFor,
  Show as SolidShow,
  type Element as SolidElement,
} from "#solid"

/** Same `Record<string, unknown>` props boundary as `Show`/`For`. */
export function createComponent(
  component: (props: never) => SolidElement,
  props: Record<string, unknown>
): SolidElement {
  return SolidCreateComponent(component as never, props)
}

/** A `Record<string, unknown>` props boundary keeps reactive getters intact:
 *  ScriptC 0.6.1 in TS mode rejects a getter satisfying a fixed data-property
 *  shape, while Solid's `Show`/`For` props are ordinary objects at runtime. */
export function Show(props: Record<string, unknown>): SolidElement {
  return SolidShow(props as never)
}

export function For(props: Record<string, unknown>): SolidElement {
  return SolidFor(props as never)
}

/** Attach reactive getters to a props object without `Object.defineProperties`.
 *  ScriptC 0.6.1 in TS mode has no lowering for `Object.defineProperties`, and
 *  rejects a `get` inside an object literal that spreads another object. Using
 *  `Object.defineProperty` with plain function values keeps every getter live. */
export function withGetters(
  base: Record<string, unknown>,
  getters: Record<string, () => unknown>
): Record<string, unknown> {
  for (const key of Object.keys(getters)) {
    Object.defineProperty(base, key, {
      enumerable: true,
      configurable: true,
      get: getters[key],
    })
  }
  return base
}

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
