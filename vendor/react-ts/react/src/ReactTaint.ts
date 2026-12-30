import { enableTaint } from "shared/ReactFeatureFlags";
import getPrototypeOf from "shared/getPrototypeOf";
import binaryToComparableString from "shared/binaryToComparableString";
import ReactSharedInternals from "./ReactSharedInternalsServer";
const {
  TaintRegistryObjects,
  TaintRegistryValues,
  TaintRegistryByteLengths,
  TaintRegistryPendingRequests
} = ReactSharedInternals;
interface Reference {}
const TypedArrayConstructor = getPrototypeOf(Uint32Array.prototype).constructor;
const defaultMessage = "A tainted value was attempted to be serialized to a Client Component or Action closure. " + "This would leak it to the client.";
function cleanup(entryValue: string | bigint): void {
  const entry = TaintRegistryValues.get(entryValue);
  if (entry !== undefined) {
    TaintRegistryPendingRequests.forEach(function (requestQueue) {
      requestQueue.push(entryValue);
      entry.count++;
    });
    if (entry.count === 1) {
      TaintRegistryValues.delete(entryValue);
    } else {
      entry.count--;
    }
  }
}
const finalizationRegistry = typeof FinalizationRegistry === "function" ? new FinalizationRegistry(cleanup) : null;
export function taintUniqueValue(message: string | null | undefined, lifetime: Reference, value: string | bigint | $ArrayBufferView): void {
  if (!enableTaint) {
    throw new Error("Not implemented.");
  }
  message = "" + (message || defaultMessage);
  if (lifetime === null || typeof lifetime !== "object" && typeof lifetime !== "function") {
    throw new Error("To taint a value, a lifetime must be defined by passing an object that holds " + "the value.");
  }
  let entryValue: string | bigint;
  if (typeof value === "string" || typeof value === "bigint") {
    entryValue = value;
  } else if (value instanceof TypedArrayConstructor || value instanceof DataView) {
    TaintRegistryByteLengths.add(value.byteLength);
    entryValue = binaryToComparableString(value);
  } else {
    const kind = value === null ? "null" : typeof value;
    if (kind === "object" || kind === "function") {
      throw new Error("taintUniqueValue cannot taint objects or functions. Try taintObjectReference instead.");
    }
    throw new Error("Cannot taint a " + kind + " because the value is too general and not unique enough to block globally.");
  }
  const existingEntry = TaintRegistryValues.get(entryValue);
  if (existingEntry === undefined) {
    TaintRegistryValues.set(entryValue, {
      message,
      count: 1
    });
  } else {
    existingEntry.count++;
  }
  if (finalizationRegistry !== null) {
    finalizationRegistry.register(lifetime, entryValue);
  }
}
export function taintObjectReference(message: string | null | undefined, object: Reference): void {
  if (!enableTaint) {
    throw new Error("Not implemented.");
  }
  message = "" + (message || defaultMessage);
  if (typeof object === "string" || typeof object === "bigint") {
    throw new Error("Only objects or functions can be passed to taintObjectReference. Try taintUniqueValue instead.");
  }
  if (object === null || typeof object !== "object" && typeof object !== "function") {
    throw new Error("Only objects or functions can be passed to taintObjectReference.");
  }
  TaintRegistryObjects.set(object, message);
}