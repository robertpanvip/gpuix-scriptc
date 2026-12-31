// @ts-nocheck
import { dynLen, dynPush, dynHas, dynGet, dynAdd } from "../../solid2-signals/dyn.ts";
import { guessesWaiting, optimisticWrite, guessedValueOf, pendingGuessOf } from "../core/guesses.ts";
import { covered, underOf } from "../core/truth.ts";
import { readGuesses, setLaneValue, lanes } from "../core/lanes.ts";
import { CONFIG_GUESS, EFFECT_RENDER, CONFIG_CHILDREN_FORBIDDEN, NOT_PENDING, CONFIG_OVERRIDE, CONFIG_HELD, REACTIVE_REASK, STATUS_PENDING } from "../core/constants.ts";
import { link } from "../core/graph.ts";
import { signal, joinPassAt, context, read } from "../core/core.ts";
import { actionDepth, GlobalQueue, txOf, resolveTx, merge, question, laneDirty, insertSubs, joinFuture, passLane, installStoreHooks, clock, storeCommitHook, storeParkHook, staleReader, transactions } from "../core/scheduler.ts";
import { storeSetter, installGuesses, installList, installStands, unwrapStore, chainedRaw, releaseSettled, linkedTo } from "./store.ts";
import { listEngine, onListGuess } from "./list.ts";
import { $STORE, isWrappable } from "./types.ts";
import { createProjectionInternal, installAsk } from "./projection.ts";

/** store/optimistic.ts `echoes`: reconcile would write nothing into `a`
 * from `b` (the server's echo of a guessed row, #3898). */
function echoes(e: unknown, t: unknown) {
  if (e === t) return true;
  if (!isWrappable(e) || !isWrappable(t)) return false;
  e = unwrapStore(e);
  t = unwrapStore(t);
  if (e === t) return true;
  if (chainedRaw(e) || chainedRaw(t)) return false;
  const n: unknown = Object.keys(e);
  if (Array.isArray(e) !== Array.isArray(t) || dynLen(n) !== Object.keys(t).length) return false;
  for (const s: unknown of n) if (!Object.hasOwn(t, s) || !echoes(e[s], t[s])) return false;
  return true;
}
const echo: unknown = (e: unknown, t: unknown) => {
  try {
    return echoes(e, t);
  } catch {
    return false;
    // a cycle is not plain data
  }
};
GlobalQueue.sn = echo;
installGuesses(optimisticWrite, guessedValueOf, underOf, echo);

/** A setter that read another action's live guess and wrote nothing (the
 * row it would remove is already gone) still depends on that guess landing:
 * its action guesses the family's touch node, so the two entangle as a
 * write beside the read does (D-33, ruled 2026-11-18). */
function settle(e: unknown, t: unknown) {
  const n: unknown = readGuesses.length;
  const s: unknown = guessesWaiting();
  storeSetter(e, t);
  if (actionDepth && readGuesses.length > n && guessesWaiting() === s) {
    const t: unknown = e[$STORE].rr;
    optimisticWrite(t.tn ??= signal(0), (e: unknown) => e + 1);
  }
}

/** The family's guesses still in a lane. */
function live(e: unknown) {
  const t: unknown = [];
  if (e.g) for (const n: unknown of e.g) n.l & CONFIG_OVERRIDE || pendingGuessOf(n) !== NOT_PENDING ? dynPush(t, n) : e.g.delete(n);
  return t;
}

/** store/optimistic.ts `reasked`: the open question re-asks the same one (D-34 ¶3). */
function reasked(e: unknown) {
  if (e.R & REACTIVE_REASK || e.T?.Ve) return true;
  const t: unknown = e.T?.se;
  if (!t?.size) return false;
  for (const n: unknown of t) if (n === e || !(n.R & REACTIVE_REASK || n.T?.Ve)) return false;
  return true;
}
const sameAction: unknown = (e: unknown, t: unknown) => resolveTx(e._parent) === resolveTx(t._parent);

// store/optimistic.ts `ask`: a new question over guesses that answer the
// old one (D-34, #4336) — stamped with this flush's clock.
installAsk((e: unknown) => {
  const t: unknown = live(e);
  if (t.length === 0) return;
  if (reasked(e.node)) return (e: unknown) => e.o.u.T?.Re?.P;
  let n: unknown = ~clock;
  for (const e: unknown of t) {
    if (passLane === null) n = clock + 1;else if (sameAction(txOf(e), passLane)) return;
  }
  if ((e.dn = n) > 0) asked.add(e), joinFuture(null);
});

// The derive re-asking in a lane of another hold than the one that guessed
// this target writes it: the two holds merge, and the lane reveals with
// them (D-33, D-34).
GlobalQueue.ss = (e: unknown) => {
  const t: unknown = e.O?.rr?.node?.T?.Re;
  const n: unknown = txOf(e);
  if (!t?.P || sameAction(t, n)) return;
  const s: unknown = resolveTx(n._parent);
  merge(resolveTx(t._parent), s);
  t.over = resolveTx(s);
  t.un = true;
};

// A truth landing on a keyed list's shown guess folds beneath it (D-34): the
// guess stays the screen's until its hold commits, where rows pair by key;
// the graph outside the lane re-derives from the truth now (`foldedRead`).
// An older question's answer waits beneath (D-34 provenance).
installList(listEngine);

// A keyed list guess is kept as its edit: the rows it added and the keys it
// removed. The answer to a question it was not written over is not its
// truth (D-34): the edit is made again over that answer when it lands.
onListGuess((e: unknown, t: unknown, n: unknown, s: unknown, r: unknown) => {
  const o: unknown = e.rr.node;
  const i: unknown = e.rr.key;
  if (!i) return;
  // Written while the derive asks a new question (an input changed, not a
  // `refresh()`): it does not answer that question.
  if (o && o.m & STATUS_PENDING && !reasked(o)) e.over = true;
  const kOf: unknown = (e: unknown) => isWrappable(e) ? i(e) : undefined;
  const a: unknown = new Set(n.map(kOf));
  const f: unknown = new Set(s);
  const u: unknown = new Set();
  [...t, ...s].forEach((e: unknown, n: unknown) => {
    const s: unknown = kOf(e);
    if (s !== undefined && (!dynHas(a, s) || n < t.length && dynHas(f, e))) dynAdd(u, s);
  });
  const c: unknown = r && e.lg ? e.lg.qs : new Set();
  e.lg = {
    rows: n,
    removed: u,
    qs: c.add(question)
  };
});
function edited(e: unknown, t: unknown) {
  const n: unknown = e.rr.key;
  const kOf: unknown = (e: unknown) => isWrappable(e) ? n(e) : undefined;
  const {
    rows: s,
    removed: r
  } = e.lg;
  const o: unknown = new Map(t.map((e: unknown) => [kOf(e), e]));
  const i: unknown = new Set();
  const a: unknown = [];
  for (const t: unknown of s) {
    const n: unknown = kOf(t);
    if (n !== undefined && dynHas(o, n)) dynPush(a, e.rr.map.has(t) ? t : dynGet(o, n)), dynAdd(i, n);else if (n === undefined || !dynHas(r, n)) dynPush(a, t);
  }
  for (const e: unknown of t) {
    const t: unknown = kOf(e);
    if (!dynHas(i, t) && !dynHas(r, t)) dynPush(a, e);
  }
  return a;
}
GlobalQueue.In = (e: unknown, t: unknown, n: unknown) => {
  const s: unknown = e.O;
  if (s === undefined || !s.l || e !== s.k || !s.rr.key) return undefined;
  // The answer to a question the guess was not written over is not its
  // truth: it waits beneath, and its frame is held with the guess's hold.
  // The truth of an action whose own guess is on this list, entangled with
  // a later one's: the hold's own staging, beneath the guesses until the
  // hold commits (D-33).
  if (n && !s.over && s.lg?.qs.has(question)) return true;
  if (s.lg && (s.over || n)) {
    const n: unknown = txOf(e);
    const r: unknown = s.rr.node?.T?.Re;
    if (s.over && r) n.over = r;
    const o: unknown = edited(s, t);
    if (!e.ye(guessedValueOf(e), o)) setLaneValue(e, n, o), laneDirty(e, n);
    return true;
  }
  return n || fold(e, t);
};
function fold(e: unknown, t: unknown) {
  const n: unknown = txOf(e);
  if (!n.Ue) return false;
  const s: unknown = guessedValueOf(e);
  if (!e.ye(s, t) && !echo(s, t)) n.folded = foldedRead;else GlobalQueue.tn?.(n);
  if (n.folded) insertSubs(e);
  joinFuture(resolveTx(n._parent ?? n));
  return true;
}
function foldedRead(e: unknown, t: unknown) {
  if (!(t.l & CONFIG_GUESS) || passLane !== null || e.i === EFFECT_RENDER || e.l & CONFIG_CHILDREN_FORBIDDEN || t.O?.rr?.node === e) return NOT_PENDING;
  const n: unknown = txOf(t);
  joinPassAt(e, resolveTx(n._parent ?? n));
  if (t.ue !== NOT_PENDING) return t.ue;
  return covered(t);
}

// store/optimistic.ts `park`: a new question from mainline over a guess a
// frame still reads holds the flush with the guess's action (D-34, #4336).
const asked: unknown = new Set();
const prevPark: unknown = storeParkHook;
const prevCommit: unknown = storeCommitHook;
installStoreHooks((e: unknown) => {
  prevPark?.(e);
  for (const t: unknown of asked) {
    if (t.dn !== clock + 1) {
      asked.delete(t);
      continue;
    }
    for (const n: unknown of live(t)) for (let t: unknown = n.o; t !== null; t = t.t) if (t.Ne === t.u.de) {
      merge(txOf(n)._parent, e);
      break;
    }
  }
}, () => {
  prevCommit?.();
  releaseSettled((e: unknown) => pendingGuessOf(e) !== NOT_PENDING || transactions.some((t: unknown) => t.ln.includes(e)) || lanes.some((t: unknown) => t.ln.includes(e)));
});

/** store/optimistic.ts `held`: a derivation a pending render effect reads,
 * through unknown chain of pending derivations (#4561). */
function held(e: unknown, t: unknown = new Set()) {
  for (let n: unknown = e.o; n; n = n.t) {
    const e: unknown = n.u;
    if (e.m & STATUS_PENDING && (e.i === EFFECT_RENDER || !e.i && !t.has(e) && (t.add(e), held(e, t)))) return true;
  }
}

/** Packing stride for per-pass `(depGen, standingCode)` tags in `fam.h` (codes 2 and 3). */
const HELD_STRIDE: unknown = 4;

/** The pass a re-ask's stand-in (code 3) was judged for, and its run. */
let standR: unknown = null,
  standG: unknown = 0;
const standsOf: unknown = (e: unknown) => {
  const t: unknown = e.rr;
  if (live(t).length === 0) return e.over = false;
  const n: unknown = t.dn;
  const own: unknown = (e: unknown) => e !== null && e !== undefined && e.l & CONFIG_OVERRIDE;
  const has: unknown = () => own(e.k) || e.n !== null && Reflect.ownKeys(e.n).some((t: unknown) => own(e.n[t]));
  // Over a new question: only a target carrying a guess stands in — whoever
  // asked. A reader that joined another action's lane (it reads that
  // action's guess elsewhere) waits for the answer too, so a `Loading on`
  // region remounted under it shows its fallback (F-2, F-6, #4929).
  if (n === clock + 1 && (passLane === null ? !has() : !live(t).some((e: unknown) => e.l & CONFIG_OVERRIDE && sameAction(txOf(e), passLane))) || n === ~clock) return false;
  const s: unknown = context;
  const r: unknown = t.node;
  const foreignReask: unknown = () => s?._ !== undefined && s.i !== EFFECT_RENDER && r.T?.Ve && r.T.Re && !live(t).some((e: unknown) => {
    const t: unknown = txOf(e);
    return resolveTx(t._parent ?? t) === txOf(r);
  });
  const keep: unknown = (e: unknown) => (link(r, s), staleReader(s, txOf(r)), (t.h ??= new WeakMap()).set(s, s.de * HELD_STRIDE + e), e);
  // Linked by this pass's hold or a foreign refresh's stale-reader link
  // (below): its other reads keep the guess (D-34, F-11).
  if (s?.C !== undefined && linkedTo(s, r)) {
    const e: unknown = t.h?.get(s);
    if (e !== undefined) {
      const n: unknown = e - s.de * HELD_STRIDE;
      if (n === 2 || n === 3) return n;
      if (e % HELD_STRIDE === 3 && foreignReask()) return keep(3);
      t.h.delete(s);
    }
    return false;
  }
  // A guess over a question in flight it does not answer (D-34): a reader
  // in the frame's hold keeps observing the flight (F-1, #4561) — linked as
  // a stale reader of its hold, and served the guess like lane work.
  if (e.over && s?.m & STATUS_PENDING) {
    if (s.i === EFFECT_RENDER) read(r);else if (held(s)) {
      if (!r.T?.Re) read(r);else return keep(2);
    }
  }
  // #4786 (store/optimistic.ts): guesses standing in (A17) for a
  // `refresh()` another action holds (D-34 ¶3) leave a derivation reading
  // them a stale reader of that refetch (A15): linked, re-derived at the
  // landing (F-11). A render effect reads its memo's frame.
  else if (foreignReask()) return keep(3);
  return reasked(r) ? 3 : true;
};
installStands((e: unknown) => {
  const t: unknown = standsOf(e);
  if (t === 3) {
    const e: unknown = context;
    standG = (standR = e?.Qe ? e.Ke : e)?.de ?? 0;
  }
  return t;
}, (e: unknown, t: unknown) => (t?.Qe ? t.Ke : t) === standR && standG === standR.de && (e.l & (CONFIG_HELD | CONFIG_OVERRIDE)) === CONFIG_HELD);
function makeOptimisticStore(e: unknown, t: unknown, n: unknown) {
  // Over another store (#3672's shape) the view chains to it (a store seed,
  // createProjectionInternal): base commits are the truth beneath the guesses.
  const s: unknown = typeof e === "function";
  const r: unknown = createProjectionInternal(s ? e : null, s ? t : e, s ? n : t, true);
  return [r, (e: unknown) => settle(r, e)];
}
export { makeOptimisticStore };
