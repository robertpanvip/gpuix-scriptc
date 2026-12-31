import type { Fiber } from "./ReactInternalTypes";
import { getStackByFiberInDevAndProd } from "./ReactFiberComponentStack";
const CapturedStacks: WeakMap<object, CapturedValue<unknown>> = new WeakMap();
export type CapturedValue<T> = {
  readonly value: T;
  source: Fiber | null;
  stack: string | null;
};
export function createCapturedValueAtFiber<T>(value: T, source: Fiber): CapturedValue<T> {
  if (typeof value === "object" && value !== null) {
    const existing = CapturedStacks.get(value);
    if (existing !== undefined) {
      return existing as CapturedValue<T>;
    }
    const captured: CapturedValue<T> = {
      value,
      source,
      stack: getStackByFiberInDevAndProd(source)
    };
    CapturedStacks.set(value, captured);
    return captured;
  } else {
    return {
      value,
      source,
      stack: getStackByFiberInDevAndProd(source)
    };
  }
}
export function createCapturedValueFromError(value: Error, stack: null | string): CapturedValue<Error> {
  const captured: CapturedValue<Error> = {
    value,
    source: null,
    stack: stack
  };
  if (typeof stack === "string") {
    CapturedStacks.set(value, captured);
  }
  return captured;
}