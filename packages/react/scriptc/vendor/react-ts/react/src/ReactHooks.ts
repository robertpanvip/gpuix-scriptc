import type { Dispatcher } from "react-reconciler/src/ReactInternalTypes";
import type { ReactContext, StartTransitionOptions, Usable, Awaited } from "shared/ReactTypes";
import { REACT_CONSUMER_TYPE } from "shared/ReactSymbols";
import ReactSharedInternals from "shared/ReactSharedInternals";
type BasicStateAction<S> = ((arg0: S) => S) | S;
type Dispatch<A> = (arg0: A) => void;
let isCallingCachedFunctionInDEV = false;
export function setIsCallingCachedFunctionInDEV(value: boolean): boolean {
  const prev = isCallingCachedFunctionInDEV;
  isCallingCachedFunctionInDEV = value;
  return prev;
}
function resolveDispatcher() {
  const dispatcher = ReactSharedInternals.H;
  
  return dispatcher as unknown as Dispatcher;
}
export function getCacheForType<T>(resourceType: () => T): T {
  const dispatcher = ReactSharedInternals.A;
  if (!dispatcher || !dispatcher.getCacheForType) {
    return resourceType();
  }
  return dispatcher.getCacheForType(resourceType);
}
export function useContext<T>(Context: ReactContext<T>): T {
  const dispatcher = resolveDispatcher();
  
  return dispatcher.useContext(Context);
}
export function useState<S>(initialState: (() => S) | S): [S, Dispatch<BasicStateAction<S>>] {
  const dispatcher = resolveDispatcher();
  return dispatcher.useState(initialState);
}
export function useReducer<S, I, A>(reducer: (arg0: S, arg1: A) => S, initialArg: I, init?: (arg0: I) => S): [S, Dispatch<A>] {
  const dispatcher = resolveDispatcher();
  return dispatcher.useReducer(reducer, initialArg, init);
}
export function useRef<T>(initialValue: T): {
  current: T;
} {
  const dispatcher = resolveDispatcher();
  return dispatcher.useRef(initialValue);
}
export function useEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
  
  const dispatcher = resolveDispatcher();
  return dispatcher.useEffect(create, deps);
}
export function useInsertionEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
  
  const dispatcher = resolveDispatcher();
  return dispatcher.useInsertionEffect(create, deps);
}
export function useLayoutEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
  
  const dispatcher = resolveDispatcher();
  return dispatcher.useLayoutEffect(create, deps);
}
export function useCallback<T>(callback: T, deps: Array<unknown> | void | null): T {
  const dispatcher = resolveDispatcher();
  return dispatcher.useCallback(callback, deps);
}
export function useMemo<T>(create: () => T, deps: Array<unknown> | void | null): T {
  const dispatcher = resolveDispatcher();
  return dispatcher.useMemo(create, deps);
}
export function useImperativeHandle<T>(ref: {
  current: T | null;
} | ((inst: T | null) => unknown) | null | void, create: () => T, deps: Array<unknown> | void | null): void {
  const dispatcher = resolveDispatcher();
  return dispatcher.useImperativeHandle(ref, create, deps);
}
export function useDebugValue<T>(value: T, formatterFn: ((value: T) => unknown) | null | undefined): void {
  
}
export function useTransition(): [boolean, (callback: () => void, options?: StartTransitionOptions) => void] {
  const dispatcher = resolveDispatcher();
  return dispatcher.useTransition();
}
export function useDeferredValue<T>(value: T, initialValue?: T): T {
  const dispatcher = resolveDispatcher();
  return dispatcher.useDeferredValue(value, initialValue);
}
export function useId(): string {
  const dispatcher = resolveDispatcher();
  return dispatcher.useId();
}
export function useSyncExternalStore<T>(subscribe: (arg0: () => void) => () => void, getSnapshot: () => T, getServerSnapshot?: () => T): T {
  const dispatcher = resolveDispatcher();
  return dispatcher.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
export function use<T>(usable: Usable<T>): T {
  const dispatcher = resolveDispatcher();
  return dispatcher.use(usable);
}
export function useMemoCache(size: number): Array<unknown> {
  const dispatcher = resolveDispatcher();
  return dispatcher.useMemoCache(size);
}
export function useEffectEvent<Args, F extends () => unknown>(callback: F): F {
  const dispatcher = resolveDispatcher();
  return dispatcher.useEffectEvent(callback);
}
export function useOptimistic<S, A>(passthrough: S, reducer: ((arg0: S, arg1: A) => S) | null | undefined): [S, (arg0: A) => void] {
  const dispatcher = resolveDispatcher();
  return dispatcher.useOptimistic(passthrough, reducer);
}
export function useActionState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink?: string): [Awaited<S>, (arg0: P) => void, boolean] {
  const dispatcher = resolveDispatcher();
  return dispatcher.useActionState(action, initialState, permalink);
}