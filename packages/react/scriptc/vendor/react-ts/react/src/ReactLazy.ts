import type { Wakeable, Thenable, FulfilledThenable, RejectedThenable, ReactDebugInfo, ReactIOInfo } from "shared/ReactTypes";
import { REACT_LAZY_TYPE } from "shared/ReactSymbols";
import noop from "shared/noop";
const Uninitialized = -1;
const Pending = 0;
const Resolved = 1;
const Rejected = 2;
type UninitializedPayload<T> = {
  _status: -1;
  _result: () => Thenable<{
    default: T;
  }>;
  _ioInfo?: ReactIOInfo;
};
type PendingPayload = {
  _status: 0;
  _result: Wakeable;
  _ioInfo?: ReactIOInfo;
};
type ResolvedPayload<T> = {
  _status: 1;
  _result: {
    default: T;
  };
  _ioInfo?: ReactIOInfo;
};
type RejectedPayload = {
  _status: 2;
  _result: unknown;
  _ioInfo?: ReactIOInfo;
};
type Payload<T> = UninitializedPayload<T> | PendingPayload | ResolvedPayload<T> | RejectedPayload;
export type LazyComponent<T, P> = {
  $$typeof: symbol | number;
  _payload: P;
  _init: (payload: P) => T;
  _debugInfo?: null | ReactDebugInfo;
  _store?: {
    validated: 0 | 1 | 2;
  };
};
// The payload is handled as a loosely-typed record: the official Flow source
// treats it the same way, and scriptc cannot lower property writes through
// the Payload union (nor generic instantiation of this initializer with an
// unknown element type).
type LazyThenable = {
  then: (onFulfilled: (moduleObject: unknown) => void, onRejected: (error: unknown) => void) => void;
  status?: string;
  value?: unknown;
  reason?: unknown;
};
function lazyInitializer(payload: unknown): unknown {
  const p = payload as Record<string | symbol, unknown>;
  if (p._status === Uninitialized) {
    const ctor = p._result as () => LazyThenable;
    const thenable = ctor();
    thenable.then((moduleObject: unknown) => {
      if (p._status === Pending || p._status === Uninitialized) {
        p._status = Resolved;
        p._result = moduleObject;
        if (thenable.status === undefined) {
          thenable.status = "fulfilled";
          thenable.value = moduleObject;
        }
      }
    }, (error: unknown) => {
      if (p._status === Pending || p._status === Uninitialized) {
        p._status = Rejected;
        p._result = error;
        if (thenable.status === undefined) {
          thenable.status = "rejected";
          thenable.reason = error;
        }
      }
    });
    if (p._status === Uninitialized) {
      p._status = Pending;
      p._result = thenable;
    }
  }
  if (p._status === Resolved) {
    const moduleObject = p._result as Record<string | symbol, unknown>;
    return moduleObject.default;
  } else {
    throw p._result;
  }
}
export function lazy<T>(ctor: () => Thenable<{
  default: T;
}>): LazyComponent<T, Payload<T>> {
  const payload: Payload<T> = {
    _status: Uninitialized,
    _result: ctor
  };
  const lazyType: LazyComponent<T, Payload<T>> = (({
    $$typeof: REACT_LAZY_TYPE,
    _payload: payload,
    _init: lazyInitializer
  } as unknown as (payload: Payload<T>) => T) as unknown as LazyComponent<T, Payload<T>>);
  
  return lazyType;
}