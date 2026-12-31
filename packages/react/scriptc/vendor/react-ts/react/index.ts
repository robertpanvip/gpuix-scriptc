// Public API entry for the scriptc-targeted React port.
//
// This is the hand-maintained public contract layer, mirroring the official
// public React API shapes. Every runtime value comes from the static ported
// implementation (./src, ./jsx, ./ReactChildren); no npm react dependency.
// Where the ported internal Flow types differ from the public contract, the
// wrapper functions below adapt the signatures — the implementations are the
// ported static code.
import * as ReactClient from "./src/ReactClient";
import type { Thenable } from "shared/ReactTypes";
import { createElement as createElementImpl, cloneElement as cloneElementImpl, isValidElement as isValidElementImpl } from "./src/jsx/ReactJSXElement";
import { forwardRef as forwardRefImpl } from "./src/ReactForwardRef";
import { Fragment } from "./src/jsx/ReactJSX";

// The ported hooks and classes already expose official public signatures.
export * from "./src/ReactClient";

// ---------------------------------------------------------------------------
// Public type contracts
// ---------------------------------------------------------------------------
export type Key = string | number;
export type RefCallback<T> = (instance: T | null) => void;
export type RefObject<T = unknown> = { current: T | null };
export type MutableRefObject<T> = { current: T };
export type Ref<T = unknown> = RefCallback<T> | RefObject<T> | null;
export type ReactElement<P = unknown, T = unknown> = {
  type: T;
  props: P;
  key: Key | null;
  ref: Ref<unknown> | null;
};
// scriptc maps the standard library `Iterable<T>` to an internal generator
// arm, which has no static layout inside a union (SC9001). Declaring the
// iterator protocol locally keeps the exact same structural contract while
// giving scriptc a normal record shape to lay out. Arrays and generators are
// structurally assignable to `ReactIterable<T>` in TypeScript.
export type ReactIteratorResult<T> =
  | { done?: false; value: T }
  | { done: true; value: unknown };
export interface ReactIterator<T> { next(): ReactIteratorResult<T> }
export interface ReactIterable<T> { [Symbol.iterator](): ReactIterator<T> }
export type ReactNode = ReactElement | ReactIterable<ReactNode> | string | number | boolean | null | undefined;
export type ReactPortal = {
  $$typeof: symbol | number;
  key: Key | null;
  containerInfo: unknown;
  children: ReactNode;
};
// Kept a plain alias: conditional types + Omit over declaration-file
// interfaces do not resolve under scriptc's checker.
export type PropsWithoutRef<P> = P;
export type RefAttributes<T> = { ref?: Ref<T> };
export type ExoticComponent<P = {}> = {
  (props: P): ReactNode;
  displayName?: string;
};
export type ProviderExoticComponent<P> = ExoticComponent<P>;
export type ConsumerExoticComponent<T> = ExoticComponent<{ children: (value: T) => ReactNode }>;
export type Context<T> = {
  Provider: ProviderExoticComponent<{ value: T; children?: ReactNode }>;
  Consumer: ConsumerExoticComponent<T>;
  displayName?: string;
};
export type ForwardRefExoticComponent<P> = ExoticComponent<P>;

// ---------------------------------------------------------------------------
// Public API wrappers (values are the ported static implementations)
// ---------------------------------------------------------------------------
export function createElement(type: unknown, props?: unknown, ...children: ReactNode[]): ReactElement<unknown> {
  return createElementImpl(type, (props as Record<string, unknown>), ...children) as unknown as ReactElement<unknown>;
}
export function cloneElement(element: ReactElement<unknown>, config?: unknown, ...children: ReactNode[]): ReactElement<unknown> {
  return cloneElementImpl(element as Parameters<typeof cloneElementImpl>[0], (config as Record<string, unknown>), ...children) as unknown as ReactElement<unknown>;
}
export function isValidElement<P = unknown>(element: unknown): element is ReactElement<P> {
  return isValidElementImpl(element);
}
export function forwardRef<T, P = {}>(
  render: (props: PropsWithoutRef<P>, ref: Ref<T>) => ReactNode,
): ForwardRefExoticComponent<PropsWithoutRef<P> & RefAttributes<T>> {
  return forwardRefImpl(render as unknown as (props: unknown, ref: React$RefSetter<unknown>) => unknown) as unknown as ForwardRefExoticComponent<PropsWithoutRef<P> & RefAttributes<T>>;
}
export function lazy<T>(factory: () => Promise<{ default: T }> | { default: T }): ExoticComponent<T> {
  return ReactClient.lazy(factory as unknown as () => Thenable<{ default: unknown }>) as unknown as ExoticComponent<T>;
}

export const Children = {
  map: ReactClient.Children.map,
  forEach: ReactClient.Children.forEach,
  count: ReactClient.Children.count,
  toArray: ReactClient.Children.toArray,
  only: (children: unknown): ReactElement<unknown> => ReactClient.Children.only(children) as ReactElement<unknown>,
};
export { Fragment };
