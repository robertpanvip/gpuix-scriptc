import type { AsyncDispatcher, Fiber } from "./ReactInternalTypes";
import { callClientCache } from "./ReactFiberClientCache";
import { disableClientCache } from "shared/ReactFeatureFlags";
import { current as currentOwner } from "./ReactCurrentFiber";
export const DefaultAsyncDispatcher: AsyncDispatcher = {} as any;
if (!disableClientCache) {
  DefaultAsyncDispatcher.cache = callClientCache;
}
if (__DEV__) {
  DefaultAsyncDispatcher.getOwner = (): null | Fiber => {
    return currentOwner;
  };
}