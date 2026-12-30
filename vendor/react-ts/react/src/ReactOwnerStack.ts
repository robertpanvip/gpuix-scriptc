import ReactSharedInternals from "shared/ReactSharedInternals";
export function captureOwnerStack(): null | string {
  if (__DEV__) {
    const getCurrentStack = ReactSharedInternals.getCurrentStack;
    if (getCurrentStack === null) {
      return null;
    }
    return getCurrentStack();
  }
  return null;
}