import type { Computed, Signal } from "../core/types.js";
import { type StoreFamily } from "./target.js";
import { $STORE } from "./types.js";
export { $STORE };
/** At a commit: release the lane-carried nodes nobody reads that no live
 * transaction or lane still lists (optimistic.ts). A derive's family
 * keeps them: its re-run can bring a displaced guess back (#4336). */
export declare function releaseSettled(live: (n: any) => boolean): void;
declare const ABSENT: any;
interface Target {
    /** seed + identity */
    v: any;
    /** value nodes */
    n: Record<PropertyKey, Signal<any>> | null;
    /** presence nodes */
    h: Record<PropertyKey, Signal<boolean>> | null;
    /** structure version */
    k: Signal<any> | null;
    /** proxy */
    p: any;
    /** array? */
    r: boolean;
    /** derived-store family (projection), or null */
    _fam: StoreFamily | null;
    /** the family code reads these names */
    dk: null;
    /** a write took a key away: a node may hold ABSENT (keysOf filters) */
    gone: boolean;
    /** the raw's own properties are all plain data (enumerable, writable, no
     * accessor): snapshot copies by assignment (undefined: not asked yet) */
    pl: boolean | undefined;
    /** asked once: an array raw's non-index own keys (symbols, named), a
     * record raw's own keys */
    mk: PropertyKey[] | null;
    /** a plain store's deep() node: bumped by every write to this target */
    dv: Signal<number> | null;
    s: boolean;
    /** chained: the store a derive returned, read through live (#2941) */
    c: any;
    /** chain version: bumped when the chain switches */
    cv: Signal<number> | null;
    /** the proxy handler (swapped for the chain's) */
    hd: ProxyHandler<any> | null;
    /** written: a node may differ from the raw */
    w: boolean;
    /** the open setter whose draft reached this plain target */
    ws: number;
    /** the store this target was first reached from */
    rt: Target;
    /** a node exists for a key the raw lacks */
    x: boolean;
    /** how many value and presence nodes it holds */
    q: number;
    /** prototype node (a class member read, or a swap) */
    o: Signal<any> | null;
    /** an optimistic family's list: `k` holds its rows, one node (D-33) */
    l: boolean;
    /** the open setter's copy of the rows, written to `k` when it closes */
    da: any[] | null;
    /** a list guess written over a question in flight (optimistic.ts) */
    over: boolean;
    lg: any;
    /** per-action key nodes of an optimistic record (D-33) */
    ks: Map<number, Signal<number>> | null;
    /** the first parent this target was reached through (reconcile's gate) */
    u: Target | null;
    /** this target or one below it (through `u`) ever had a node: reconcile
     * descends only here (#2902; sticky, as store.ts's STORE_DESC was) */
    d: boolean;
    /** the source object the last keyed reconcile merged in, while no write
     * since touched this target or one below it (cleared up `u`) */
    sv: any;
}
/** A chained target's key with no own value reads the chained store. */
declare const DELEGATE: {};
declare let writing: number;
/** Optimistic families' guess hooks (optimistic.ts installs them), so a
 * bundle without optimistic stores carries no guess engine. */
declare let guess: ((n: Signal<any>, v: any) => void) | null;
declare let guessed: ((n: Signal<any>) => any) | null;
declare let under: ((n: Signal<any>) => any) | null;
declare let echo: ((a: any, b: any) => boolean) | null;
export declare function installGuesses(w: typeof guess, g: typeof guessed, u: typeof under, e: typeof echo): void;
/** The open setter is a user's (not the derive's draft or landing). */
declare let userWrite: boolean;
/** A store proxy of this engine (asked without a trap: another engine's proxy would
 * answer a symbol read with a node). */
export declare const isStoreProxy: (v: any) => boolean;
export declare function wrapStore(v: any, fam?: StoreFamily | null, u?: Target | null): any;
declare function child(t: Target, v: any): any;
declare function inDraft(t: Target): boolean;
export declare const unwrapStore: (v: any) => any;
/** A row a list guess put where the truth has another (or none), with the
 * list's node and the row it replaced: reading the index is navigation;
 * what the setter reads of the row says whether its write is computed from
 * the guess (D-33). */
declare const placed: WeakMap<object, [Signal<any>, any]>;
declare function peek(node: Signal<any>, t: Target, mode?: number): any;
/** A chained target's node compares a read-through as the chain's value:
 * a guess the chain now says ends silently (A17, #3672). */
export declare const chainEq: (t: Target, key: PropertyKey) => (a: any, b: any) => boolean;
declare function nodeOf(t: Target, key: PropertyKey, init?: any): Signal<any>;
declare function noteParent(c: any, t: Target, key: PropertyKey): void;
/** A store's declared name and loc (store.ts `nameStore`). */
export declare function nameStore(proxy: any, name?: string, loc?: string): void;
/** createStore's observe registration (store.ts): owner graph, name, loc. */
export declare function observeStore(proxy: any, options?: {
    name?: string;
    loc?: string;
}): void;
/** A chained list's rows are the chain's while nothing of its own covers them. */
declare const CHAINED: any[];
export interface ListEngine {
    ix(key: PropertyKey): number;
    eq(t: Target): (a: any[], b: any[]) => boolean;
    unchain(t: Target, keys: PropertyKey[], own: (key: PropertyKey) => any): void;
    root(t: Target): void;
    made(t: Target, byKey: Map<any, any>, keyOf: (row: any) => any): Set<any> | null;
    hold(t: Target): any;
    value(t: Target, i: number, mode: number): any;
    get(t: Target, i: number, tracked: boolean): any;
    has(t: Target, i: number, tracked: boolean): boolean;
    write(t: Target, i: number, v: any): void;
    mark(): number;
    close(from: number): void;
    screen(t: Target): any[] | null;
    pair(t: Target, row: any, rows: WeakMap<object, Target>): Target | undefined;
}
export declare const installList: (l: ListEngine) => void;
declare function keyNode(t: Target): Signal<any>;
/** One node write: core stages it. A derive's own write is its derive's
 * (held with it, or a lane's work) — `holdWithDerive`, as in store.ts. */
declare function put(t: Target, node: Signal<any>, v: any): void;
export declare function linkedTo(c: Computed<any>, n: Signal<any>): boolean;
/** store.ts `pullFamily`: bring the derive up to date before serving. */
/** The optimistic engine's judgement (optimistic.ts): the family's
 * guesses stand in for its flight (A17). */
declare let stands: (t: Target) => boolean | 2 | 3;
/** optimistic.ts: `node` is a held leaf the pass `c` reads as committed,
 * standing in for a refresh's re-ask (D-34). Asked only while `standing`. */
declare let stoodIn: (node: Signal<any>, c: unknown) => unknown;
export declare function installStands(fn: typeof stands, inFn: typeof stoodIn): void;
/** One target over the old raw, the new raw's differing leaves staged on it
 * under `node`'s hold. Another store's row is not this store's to stage on:
 * the write stays in the view (CS-R4). */
declare function stageRow(fam: StoreFamily, ov: any, nv: any, node: Signal<any>): boolean;
export declare function storeRunDirect(fn: () => void): void;
declare const carries: (n: any) => boolean;
declare function frameRead(t: Target, node: Signal<any>, tracked: boolean): any;
/** A chained target's traps: a key with no own value reads the chained
 * store's proxy (its identity, its nodes: inner writes flow with no
 * re-derive, #2941); a switch of chain notifies through `cv`. */
/** A read through the chain. A user's draft composes on what the user
 * sees: the chain's own guesses too (the writer's view, #3672 shadow). */
declare const inner: (t: Target, fn: () => any) => any;
/** The raws a chain reads through: no data of their own (an echo compares
 * them by identity, optimistic.ts). */
export declare const chainRaws: WeakSet<object>;
export declare const chainedRaw: (v: any) => boolean;
declare function subChain(t: Target, key: PropertyKey, iv: any): any;
/** A derived store seeded with another store reads it through live. */
export declare const chainStore: (proxy: any, next: any) => void;
declare function replace(t: Target, next: any): void;
export declare function storeSetter<T>(proxy: T, fn: (draft: T) => T | void, guard?: boolean): void;
export declare const installLanded: (fn: () => void) => void;
export declare function makeStore<T extends object>(value: T, shallow?: boolean, options?: {
    name?: string;
    loc?: string;
}): [T, (fn: (draft: T) => T | void) => void];
/** A list answering a derived store seeded with a record (a seedless
 * derive's `{}`): the root becomes a list, over a raw of its own. */
export declare function listRoot(proxy: any): void;
/** Keyed merge of `next` into the store (inside a setter). */
export declare function reconcileStore(proxy: any, next: any, keyFn: ((v: any) => any) | null, root?: 0 | 1 | 2): void;
/** A row no write moved off its raw keys by the raw (no proxy read). */
declare function keyOf(map: WeakMap<object, any>, keyFn: (v: any) => any, p: any): any;
/** Plain copy of the reader's frame; untouched subtrees keep source identity. */
export declare function storeSnapshot(value: any, seen?: Map<object, any>, fam?: StoreFamily | null): any;
export declare function storeDeep(value: any): any;
/** For the optimistic list engine (list.ts). */
export { ABSENT, CHAINED, DELEGATE, carries, child as storeChild, frameRead, inDraft, inner as storeInner, keyNode, keyOf as storeKeyOf, nodeOf as storeNodeOf, noteParent, peek as storePeek, placed, put as storePut, replace as storeReplace, stageRow, subChain, echo as storeEcho, guess as storeGuess, guessed as storeGuessed, under as storeUnder, userWrite as storeUserWrite, writing as storeWriting };
export type { Target as Target };
