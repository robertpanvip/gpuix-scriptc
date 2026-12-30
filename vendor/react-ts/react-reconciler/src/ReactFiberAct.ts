import ReactSharedInternals from "shared/ReactSharedInternals";
export function isConcurrentActEnvironment(): void | boolean {
  if (__DEV__) {
    const isReactActEnvironmentGlobal = typeof IS_REACT_ACT_ENVIRONMENT !== "undefined" ? IS_REACT_ACT_ENVIRONMENT : undefined;
    if (!isReactActEnvironmentGlobal && ReactSharedInternals.actQueue !== null) {
      console.error("The current testing environment is not configured to support " + "act(...)");
    }
    return isReactActEnvironmentGlobal;
  }
  return false;
}