import type { Ledger, LedgerKind, LedgerTotals, LedgerTotal, LedgerDataObject } from "react-server/src/ReactFlightLedgers";
import { enableFlightLedgers } from "shared/ReactFeatureFlags";
import ReactSharedInternals from "shared/ReactSharedInternals";
import { REACT_LEDGER_DATA_TYPE, REACT_LEDGER_TOTAL_TYPE } from "shared/ReactSymbols";
import { BIT_LEDGER, MASK_LEDGER, MIN_LEDGER, MAX_LEDGER, SET_LEDGER } from "react-server/src/ReactFlightLedgers";
function createLedger<E>(kind: LedgerKind): Ledger<E> {
  if (!enableFlightLedgers) {
    throw new Error("Not implemented.");
  }
  const type = {
    kind
  };
  if (__DEV__) {
    if (Object.freeze) {
      Object.freeze(type);
    }
  }
  return type;
}
export function createBitLedger(): Ledger<void> {
  return createLedger(BIT_LEDGER);
}
export function createMaskLedger(): Ledger<number> {
  return createLedger(MASK_LEDGER);
}
export function createMinLedger(): Ledger<number> {
  return createLedger(MIN_LEDGER);
}
export function createMaxLedger(): Ledger<number> {
  return createLedger(MAX_LEDGER);
}
export function createSetLedger<K>(): Ledger<K> {
  return createLedger(SET_LEDGER);
}
function normalizeLedgerEntry(type: Ledger<never>, entry: unknown): unknown {
  switch (type.kind) {
    case BIT_LEDGER:
      return true;
    case MASK_LEDGER:
      return (entry as any) >>> 0;
    case MIN_LEDGER:
    case MAX_LEDGER:
      if (typeof entry === "number" && isNaN(entry)) {
        throw new Error("NaN cannot be added to a min or max ledger. NaN compares as " + "neither smaller nor larger than any number, so the total would " + "depend on the order of the writes.");
      }
      return entry === 0 ? 0 : entry;
    default:
      {
        if ((typeof entry === "object" || typeof entry === "function") && entry !== null) {
          throw new Error("Only a primitive can be added to a set ledger. A set ledger " + "nets entries by value, but a Set can only compare this entry " + "by reference, so structurally equal entries would silently " + "count as distinct. Primitives are the only entries whose " + "equality is well defined.");
        }
        if (typeof entry === "symbol" && Symbol.keyFor(entry) === undefined) {
          throw new Error("Only a global symbol received from Symbol.for(...) can be added " + "to a set ledger. A set ledger nets entries by value, but a " + "symbol that is not registered has no name to net it by, so no " + "other entry could ever equal it and it could not reach the " + "client.");
        }
        return entry === 0 ? 0 : entry;
      }
  }
}
export function addToLedger<E>(ledger: Ledger<E>, entry: E): void {
  const normalized = normalizeLedgerEntry(ledger, entry);
  const dispatcher = ReactSharedInternals.A;
  if (dispatcher === null || dispatcher.addToLedger === undefined) {
    return;
  }
  dispatcher.addToLedger(ledger, normalized);
}
export function captureLedgers<T, V extends ReadonlyArray<Ledger<never>>>(input: T, ledgers: V): {
  readonly data: T;
  readonly ledgers: LedgerTotals<V>;
} {
  const totals: Array<LedgerTotal> = [];
  for (let i = 0; i < ledgers.length; i++) {
    totals.push({
      $$typeof: REACT_LEDGER_TOTAL_TYPE,
      type: ledgers[i],
      then() {
        throw new Error("A ledger total cannot be read in a Server Components environment. " + "Pass it to the client, where it resolves after the response has " + "finished streaming.");
      }
    });
  }
  const data: LedgerDataObject<T> = {
    $$typeof: REACT_LEDGER_DATA_TYPE,
    totals,
    input
  };
  return {
    data: data as any,
    ledgers: totals as any
  };
}