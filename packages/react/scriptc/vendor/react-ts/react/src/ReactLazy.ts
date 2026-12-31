// @ts-nocheck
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
function lazyInitializer(payload: unknown): unknown {
  if (payload._status === Uninitialized) {
    let resolveDebugValue: ((arg0: void | T) => void) | null = null;
    let rejectDebugValue: ((arg0: unknown) => void) | null = null;
    
    const ctor = payload._result;
    const thenable = ctor();
    thenable.then(moduleObject => {
      if (payload._status === Pending || payload._status === Uninitialized) {
        payload._status = Resolved;
        payload._result = moduleObject;
        
        if (thenable.status === undefined) {
          thenable.status = "fulfilled";
          thenable.value = moduleObject;
        }
      }
    }, error => {
      if (payload._status === Pending || payload._status === Uninitialized) {
        payload._status = Rejected;
        payload._result = error;
        
        if (thenable.status === undefined) {
          thenable.status = "rejected";
          thenable.reason = error;
        }
      }
    });
    
    if (payload._status === Uninitialized) {
      payload._status = Pending;
      payload._result = thenable;
    }
  }
  if (payload._status === Resolved) {
    const moduleObject = payload._result;
    
    
    return moduleObject.default;
  } else {
    throw payload._result;
  }
}
export function lazy<T>(ctor: () => Thenable<{
  default: T;
}>): LazyComponent<T, Payload<T>> {
  const payload: Payload<T> = {
    _status: Uninitialized,
    _result: ctor
  };
  const lazyType: LazyComponent<T, Payload<T>> = {
    $$typeof: REACT_LAZY_TYPE,
    _payload: payload,
    _init: lazyInitializer
  };
  
  return lazyType;
}