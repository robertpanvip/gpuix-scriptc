import { enableSuspenseThrottleConfig } from "./ReactFeatureFlags";
export const DEFAULT_SUSPENSE_THROTTLE_MS: number = 300;
const didWarnAboutInvalidThrottle: Set<string> = __DEV__ && enableSuspenseThrottleConfig ? new Set() : null as any;
export function getValidSuspenseThrottle(value: unknown): number | null {
  if (typeof value === "number" && value >= 0 && value !== Infinity) {
    return value;
  }
  return null;
}
export function validateSuspenseThrottle(value: unknown, source: string): void {
  if (__DEV__) {
    if (value !== undefined && value !== null && getValidSuspenseThrottle(value) === null && !didWarnAboutInvalidThrottle.has(source)) {
      didWarnAboutInvalidThrottle.add(source);
      console.error("%s must be a finite number greater than or equal to 0, but received `%s`. " + "The default throttle will be used instead.", source, typeof value === "number" ? value : typeof value);
    }
  }
}