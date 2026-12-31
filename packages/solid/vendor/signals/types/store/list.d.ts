import { type ListEngine, type Target as Target } from "./store.js";
/** A user's guess on a list (optimistic.ts keeps its edit, D-34). */
declare let listGuess: ((t: Target, view: any[], rows: any[], committed: any[], carried: boolean) => void) | null;
export declare const onListGuess: (fn: typeof listGuess) => void;
export declare const listEngine: ListEngine;
export {};
