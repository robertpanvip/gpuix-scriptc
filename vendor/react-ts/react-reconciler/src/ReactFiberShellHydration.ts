import type { FiberRoot } from "./ReactInternalTypes";
import type { RootState } from "./ReactFiberRoot";
export function isRootDehydrated(root: FiberRoot): boolean {
  const currentState: RootState = root.current.memoizedState as RootState;
  return currentState.isDehydrated;
}