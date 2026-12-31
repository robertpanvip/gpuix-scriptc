declare const __PROFILE__: boolean;
declare const __VARIANT__: boolean;
declare const __EXPERIMENTAL__: boolean;
declare const __NEXT_MAJOR__: boolean;
declare const __REACT_DEVTOOLS_GLOBAL_HOOK__: unknown;
declare const IS_REACT_ACT_ENVIRONMENT: boolean;

declare namespace React {
  type ComponentType = ((props: unknown) => unknown) | { new (props: unknown): unknown };
}

interface Console {
  timeStamp(label: string, start?: number, duration?: number, track?: string, group?: string, color?: string): void;
}

interface ErrorConstructor {
  prepareStackTrace?: unknown;
}

declare module "react-server/src/ReactFlightLedgers" {
  export type Ledger<T> = { kind: unknown; entries: Array<T>; totals: unknown };
  export type LedgerKind = unknown;
  export type LedgerTotals<V> = unknown;
  export type LedgerTotal = unknown;
  export type LedgerDataObject<T> = unknown;
  export const BIT_LEDGER: unknown;
  export const MASK_LEDGER: unknown;
  export const MIN_LEDGER: unknown;
  export const MAX_LEDGER: unknown;
  export const SET_LEDGER: unknown;
}
declare module "react-server/src/ReactFizzComponentStack" {
  export type ComponentStackNode = { [key: string]: unknown };
}
declare module "react-server/src/ReactFizzServer" {
  export type FizzAsyncContext = { [key: string]: unknown };
}

// Flow built-in / React-internal global types retained from official Flow source
type $FlowFixMe = unknown;
type ConsoleTask = { name: string; run: (fn: () => void) => void };
type React$Node = unknown;
type React$ElementType = unknown;
type React$ElementRef<E> = unknown;
type React$RefSetter<T> = (value: T | null) => void;
type React$Element<T> = unknown;
declare module "react-dom" {
  const ReactDOM: Record<string, unknown>;
  export = ReactDOM;
}

// Global aliases for cross-module host / reconciler types referenced by
// synthesized local assertions. Type-only: erased at compile time.
interface HostNode {
  id: number;
  type: string;
  props: Record<string, unknown>;
  ref?: unknown;
  name?: string;
}
interface HostTextNode {
  id: number;
  text: string;
}
interface MutationRenderer {
  createElement(id: number, elementType: string): void;
  destroyElement(id: number): number[];
  appendChild(parentId: number, childId: number): void;
  insertBefore(parentId: number, childId: number, beforeId: number): void;
  setStyle(id: number, style: unknown): void;
  flushMutations(): void;
}
interface PanContainer {
  renderer: MutationRenderer;
  ids: { nextElementId: number };
  portalTarget?: HostNode;
}
type HostContext = { isInsideText: boolean };
type Props = Record<string, unknown>;
type ChildSet = Array<HostNode | HostTextNode>;
type HydratableInstance = HostNode | HostTextNode;
type Instance = HostNode;
type PublicInstance = HostNode;
type Container = PanContainer;
type ReactContext<T> = import("./shared/ReactTypes").ReactContext<T>;
type RefObject = import("./shared/ReactTypes").RefObject;
type LazyComponent<T, P> = import("./shared/ReactTypes").LazyComponent<T, P>;
type ReactFragment = import("./shared/ReactTypes").ReactFragment;
type ComponentType = React.ComponentType;
type ViewTransitionProps = import("./react-reconciler/src/ReactFiberViewTransitions").ViewTransitionProps;
type ViewTransitionClass = { name: string; state: unknown };
type Transition = import("./react/src/ReactStartTransition").Transition;
type PriorityLevel = number;
type Callback = (...args: Array<unknown>) => unknown;
type Task = { callback: (() => void) | null; priorityLevel: PriorityLevel; expirationTime: number };
type onStartGestureTransitionFinish = (arg0: Transition, arg1: unknown, arg2: unknown) => () => void;
type Dispatcher = import("./react-reconciler/src/ReactInternalTypes").Dispatcher;
type AsyncDispatcher = import("./react-reconciler/src/ReactInternalTypes").AsyncDispatcher;

// Explicit model for React 19 Flow `any` dynamic values: supports arbitrary
// property access, indexing and invocation, but is NOT assignable to concrete
// reconciler types (HostNode, Fiber, Thenable, ...) without an explicit cast.
type DynamicValue = { [key: string]: DynamicValue; [key: symbol]: DynamicValue };
