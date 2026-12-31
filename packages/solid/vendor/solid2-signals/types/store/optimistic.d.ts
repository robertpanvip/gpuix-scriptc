import type { Store } from "./types.js";
export declare function makeOptimisticStore<T extends object = {}>(first: any, second?: any, third?: any): [Store<T>, (fn: (draft: T) => T | void) => void];
