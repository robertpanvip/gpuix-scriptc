import type { ReactOptimisticKey } from "./ReactSymbols";
export type { ReactOptimisticKey };
export type ReactKey = null | string | ReactOptimisticKey;
export type ReactNode = React$Element<unknown> | ReactPortal | ReactText | ReactFragment | ReactProvider<unknown> | ReactConsumer<unknown>;
export type ReactEmpty = null | void | boolean;
export type ReactFragment = ReactEmpty | Iterable<React$Node>;
export type ReactNodeList = ReactEmpty | React$Node;
export type ReactText = string | number;
export type ReactProvider<T> = {
  $$typeof: symbol | number;
  type: ReactContext<T>;
  key: ReactKey;
  ref: null;
  props: {
    value: T;
    children?: ReactNodeList;
  };
};
// Every ReactContext<T> shares one runtime layout. `T` lives only in the
// phantom unique-symbol key below (scriptc does not materialize it as a
// runtime field), so passing a context across `ReactContext<unknown>` boundaries
// never triggers SC2021/SC6001 object copying. Object identity and
// `_currentValue` therefore keep the same semantics as official React.
declare const REACT_CONTEXT_TYPE_TAG: unique symbol;

export type ReactContextBase = {
  id: number;
  $$typeof: symbol | number;
  Consumer: ReactConsumerType<unknown> | null;
  Provider: ReactContext<unknown> | null;
  _currentValue: unknown;
  _currentValue2: unknown;
  _threadCount: number;
  _currentRenderer?: Object | null;
  _currentRenderer2?: Object | null;
  displayName?: string;
};

export type ReactContext<T> = ReactContextBase & {
  readonly [REACT_CONTEXT_TYPE_TAG]?: T;
};

export type ReactConsumerType<T> = {
  $$typeof: symbol | number;
  _context: ReactContext<unknown>;
  readonly [REACT_CONTEXT_TYPE_TAG]?: T;
};
export type ReactConsumer<T> = {
  $$typeof: symbol | number;
  type: ReactConsumerType<T>;
  key: ReactKey;
  ref: null;
  props: {
    children: (value: T) => ReactNodeList;
  };
};
export type ReactPortal = {
  $$typeof: symbol | number;
  key: ReactKey;
  containerInfo: unknown;
  children: ReactNodeList;
  implementation: unknown;
};
export type RefObject = {
  current: unknown;
};
export type ReactScope = {
  $$typeof: symbol | number;
};
export type ReactScopeQuery = (type: string, props: {
  [key: string]: unknown;
}, instance: unknown) => boolean;
export type ReactScopeInstance = {
  DO_NOT_USE_queryAllNodes: (arg0: ReactScopeQuery) => null | Array<Object>;
  DO_NOT_USE_queryFirstNode: (arg0: ReactScopeQuery) => null | Object;
  containsNode: (arg0: Object) => boolean;
  getChildContextValues: <T>(context: ReactContext<T>) => Array<T>;
};
export interface Wakeable {
  then: (onFulfill: () => unknown, onReject: () => unknown) => void | Wakeable;
}
interface ThenableImpl<T> {
  then: (onFulfill: (value: T) => unknown, onReject: (error: unknown) => unknown) => void | Wakeable;
  displayName?: string;
}
interface UntrackedThenable<T> extends ThenableImpl<T> {
  status?: void;
  _debugInfo?: null | ReactDebugInfo;
}
export interface PendingThenable<T> extends ThenableImpl<T> {
  status: "pending";
  _debugInfo?: null | ReactDebugInfo;
}
export interface WeakPendingThenable<T> extends ThenableImpl<T> {
  status: "pending_weak";
  _debugInfo?: null | ReactDebugInfo;
}
export interface FulfilledThenable<T> extends ThenableImpl<T> {
  status: "fulfilled";
  value: T;
  _debugInfo?: null | ReactDebugInfo;
}
export interface RejectedThenable<T> extends ThenableImpl<T> {
  status: "rejected";
  reason: unknown;
  _debugInfo?: null | ReactDebugInfo;
}
export type Thenable<T> = UntrackedThenable<T> | PendingThenable<T> | WeakPendingThenable<T> | FulfilledThenable<T> | RejectedThenable<T>;
export type ReactRecoverableReason = string | (() => unknown);
export type ReactRecoverable = {
  $$typeof: symbol;
  _reason: ReactRecoverableReason | void;
};
export type StartTransitionOptions = {
  name?: string;
};
export type Usable<T> = Thenable<T> | ReactContext<T> | ReactRecoverable;
export type ReactCustomFormAction = {
  name?: string;
  action?: string;
  encType?: string;
  method?: string;
  target?: string;
  data?: null | FormData;
};
export type ReactFormState<S, ReferenceId> = [S, string, ReferenceId, number];
export type GestureProvider = unknown;
export type GestureOptions = {
  rangeStart?: number;
  rangeEnd?: number;
};
export type Awaited<T> = T extends null | void ? T : T extends Object ? T extends {
  then: (onfulfilled: infer F) => unknown;
} ? F extends ((value: infer V) => unknown) ? Awaited<V> : never : T : T;
export type ReactCallSite = [string, string, number, number, number, number, boolean];
export type ReactStackTrace = Array<ReactCallSite>;
export type ReactFunctionLocation = [string, string, number, number];
export type ReactComponentInfo = {
  readonly name: string;
  readonly env?: string;
  readonly key?: ReactKey;
  readonly owner?: null | ReactComponentInfo;
  readonly stack?: null | ReactStackTrace;
  readonly props?: null | {
    [name: string]: unknown;
  };
  readonly debugStack?: null | Error;
  readonly debugTask?: null | ConsoleTask;
  debugLocation?: null | Error;
};
export type ReactEnvironmentInfo = {
  readonly env: string;
};
export type ReactErrorInfoProd = {
  readonly digest: string;
};
export type JSONValue = string | boolean | number | null | {
  [key: string]: JSONValue;
} | ReadonlyArray<JSONValue>;
export type ReactErrorInfoDev = {
  readonly digest?: string;
  readonly name: string;
  readonly message: string;
  readonly stack: ReactStackTrace;
  readonly env: string;
  readonly owner?: null | string;
  cause?: JSONValue;
  errors?: JSONValue;
};
export type ReactErrorInfo = ReactErrorInfoProd | ReactErrorInfoDev;
export type ReactIOInfo = {
  readonly name: string;
  readonly start: number;
  readonly end: number;
  readonly byteSize?: number;
  readonly value?: null | Promise<unknown>;
  readonly env?: string;
  readonly owner?: null | ReactComponentInfo;
  readonly stack?: null | ReactStackTrace;
  readonly debugStack?: null | Error;
  readonly debugTask?: null | ConsoleTask;
};
export type ReactAsyncInfo = {
  readonly awaited: ReactIOInfo;
  readonly env?: string;
  readonly owner?: null | ReactComponentInfo;
  readonly stack?: null | ReactStackTrace;
  readonly debugStack?: null | Error;
  readonly debugTask?: null | ConsoleTask;
};
export type ReactTimeInfo = {
  readonly time: number;
};
export type ReactDebugInfoEntry = ReactComponentInfo | ReactEnvironmentInfo | ReactAsyncInfo | ReactTimeInfo;
export type ReactDebugInfo = Array<ReactDebugInfoEntry>;
export type ViewTransitionInstance = unknown;
export type ViewTransitionClassPerType = {
  [transitionType: "default" | string]: "none" | "auto" | string;
};
export type ViewTransitionClass = "none" | "auto" | string | ViewTransitionClassPerType;
export type GestureOptionsRequired = {
  rangeStart: number;
  rangeEnd: number;
};
export type ViewTransitionProps = {
  name?: string;
  children?: ReactNodeList;
  default?: ViewTransitionClass;
  enter?: ViewTransitionClass;
  exit?: ViewTransitionClass;
  share?: ViewTransitionClass;
  update?: ViewTransitionClass;
  parentEnter?: ViewTransitionClass;
  parentExit?: ViewTransitionClass;
  onEnter?: (instance: ViewTransitionInstance, types: Array<string>) => void | (() => void);
  onExit?: (instance: ViewTransitionInstance, types: Array<string>) => void | (() => void);
  onParentEnter?: (instance: ViewTransitionInstance, types: Array<string>) => void | (() => void);
  onParentExit?: (instance: ViewTransitionInstance, types: Array<string>) => void | (() => void);
  onShare?: (instance: ViewTransitionInstance, types: Array<string>) => void | (() => void);
  onUpdate?: (instance: ViewTransitionInstance, types: Array<string>) => void | (() => void);
  onGestureEnter?: (timeline: GestureProvider, options: GestureOptionsRequired, instance: ViewTransitionInstance, types: Array<string>) => void | (() => void);
  onGestureExit?: (timeline: GestureProvider, options: GestureOptionsRequired, instance: ViewTransitionInstance, types: Array<string>) => void | (() => void);
  onGestureParentEnter?: (timeline: GestureProvider, options: GestureOptionsRequired, instance: ViewTransitionInstance, types: Array<string>) => void | (() => void);
  onGestureParentExit?: (timeline: GestureProvider, options: GestureOptionsRequired, instance: ViewTransitionInstance, types: Array<string>) => void | (() => void);
  onGestureShare?: (timeline: GestureProvider, options: GestureOptionsRequired, instance: ViewTransitionInstance, types: Array<string>) => void | (() => void);
  onGestureUpdate?: (timeline: GestureProvider, options: GestureOptionsRequired, instance: ViewTransitionInstance, types: Array<string>) => void | (() => void);
};
export type ActivityProps = {
  mode?: "hidden" | "visible" | null | void;
  children?: ReactNodeList;
  name?: string;
};
export type SuspenseProps = {
  children?: ReactNodeList;
  fallback?: ReactNodeList;
  suspenseCallback?: (arg0: Set<Wakeable> | null) => unknown;
  unstable_avoidThisFallback?: boolean;
  defer?: boolean;
  name?: string;
  unstable_throttle?: number;
};
export type SuspenseListRevealOrder = "forwards" | "backwards" | "unstable_legacy-backwards" | "together" | "independent" | void;
export type SuspenseListTailMode = "visible" | "collapsed" | "hidden" | void;
type SuspenseListRow = Exclude<ReactNodeList, Iterable<React$Node> | AsyncIterable<React$Node>>;
type DirectionalSuspenseListProps = {
  children?: Iterable<SuspenseListRow> | AsyncIterable<SuspenseListRow>;
  revealOrder: "forwards" | "backwards" | "unstable_legacy-backwards";
  tail?: SuspenseListTailMode;
};
type NonDirectionalSuspenseListProps = {
  children?: ReactNodeList;
  revealOrder?: "independent" | "together" | void;
  tail?: void;
};
export type SuspenseListProps = DirectionalSuspenseListProps | NonDirectionalSuspenseListProps;
export type TracingMarkerProps = {
  name: string;
  children?: ReactNodeList;
};
export type ProfilerPhase = "mount" | "update" | "nested-update";
export type ProfilerProps = {
  id?: string;
  onRender?: (id: void | string, phase: ProfilerPhase, actualDuration: number, baseDuration: number, startTime: number, commitTime: number) => void;
  onCommit?: (id: void | string, phase: ProfilerPhase, effectDuration: number, commitTime: number) => void;
  children?: ReactNodeList;
};