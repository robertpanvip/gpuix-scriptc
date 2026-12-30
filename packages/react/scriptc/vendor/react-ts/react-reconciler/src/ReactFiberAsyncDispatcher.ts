import type { AsyncDispatcher, Fiber } from "./ReactInternalTypes";
import { callClientCache } from "./ReactFiberClientCache";
import { disableClientCache } from "shared/ReactFeatureFlags";
import { current as currentOwner } from "./ReactCurrentFiber";
export const DefaultAsyncDispatcher: AsyncDispatcher = {
  getOwner: () => null,
};
if (!disableClientCache) {
  DefaultAsyncDispatcher.cache = callClientCache;
}

if (!disableClientCache) {
  DefaultAsyncDispatcher.cache = callClientCache;
}