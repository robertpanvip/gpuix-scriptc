// @ts-nocheck
import type { SharedQueue, UpdateQueue } from "./ReactFiberClassUpdateQueue";
import type { OffscreenQueue } from "./ReactFiberOffscreenComponent";
import type { RetryQueue } from "./ReactFiberSuspenseComponent";
import type { RefObject, ReactContext, StartTransitionOptions, Wakeable, Usable, ReactFormState, Awaited, ReactComponentInfo, ReactDebugInfo, ReactKey } from "shared/ReactTypes";
import type { TransitionTypes } from "react/src/ReactTransitionType";
import type { Ledger } from "react-server/src/ReactFlightLedgers";
import type { WorkTag } from "./ReactWorkTags";
import type { TypeOfMode } from "./ReactTypeOfMode";
import type { Flags } from "./ReactFiberFlags";
import type { Lane, Lanes, LaneMap } from "./ReactFiberLane";
import type { RootTag } from "./ReactRootTags";
import type { Container, Instance, TimeoutHandle, NoTimeout, ActivityInstance, SuspenseInstance, TransitionStatus } from "./ReactFiberConfig";
import type { Transition } from "react/src/ReactStartTransition";
import type { TracingMarkerInstance } from "./ReactFiberTracingMarkerComponent";
import type { ConcurrentUpdate } from "./ReactFiberConcurrentUpdates";
import type { FunctionComponentUpdateQueue } from "./ReactFiberHooks";
import type { ComponentStackNode } from "react-server/src/ReactFizzComponentStack";
import type { ThenableState } from "./ReactFiberThenable";
import type { ScheduledGesture } from "./ReactFiberGestureScheduler";
export type HookType = "useState" | "useReducer" | "useContext" | "useRef" | "useEffect" | "useEffectEvent" | "useInsertionEffect" | "useLayoutEffect" | "useCallback" | "useMemo" | "useImperativeHandle" | "useDebugValue" | "useDeferredValue" | "useTransition" | "useSyncExternalStore" | "useId" | "useOptimistic" | "useFormState" | "useActionState";
export type ContextDependency<T> = {
  context: ReactContext<T>;
  next: ContextDependency<unknown> | null;
  memoizedValue: T;
};
export type Dependencies = {
  lanes: Lanes;
  firstContext: ContextDependency<unknown> | null;
  _debugThenableState?: null | ThenableState;
};
export type MemoCache = {
  data: Array<Array<unknown>>;
  index: number;
};
export type Fiber = {
  tag: WorkTag;
  key: ReactKey;
  elementType: unknown;
  type: unknown;
  stateNode: unknown;
  return: Fiber | null;
  child: Fiber | null;
  sibling: Fiber | null;
  index: number;
  ref: null | ((handle: unknown) => unknown) & {
    _stringRef: string | null | undefined;
  } | RefObject;
  refCleanup: unknown;
  pendingProps: unknown;
  memoizedProps: unknown;
  updateQueue: UpdateQueue<unknown> | OffscreenQueue | RetryQueue | null;
  updateQueueState: UpdateQueue<unknown> | null;
  updateQueueShared: SharedQueue<unknown> | null;
  functionComponentUpdateQueue: FunctionComponentUpdateQueue | null;
  memoizedState: unknown;
  dependencies: Dependencies | null;
  mode: TypeOfMode;
  flags: Flags;
  subtreeFlags: Flags;
  deletions: Array<Fiber> | null;
  lanes: Lanes;
  childLanes: Lanes;
  alternate: Fiber | null;
  actualDuration?: number;
  actualStartTime?: number;
  selfBaseDuration?: number;
  treeBaseDuration?: number;
  _debugInfo?: unknown;
  _debugOwner?: unknown;
  _debugStack?: unknown;
  _debugTask?: unknown;
  _debugNeedsRemount?: boolean;
  _debugHookTypes?: Array<HookType> | null;
};
type BaseFiberRootProperties = {
  tag: RootTag;
  containerInfo: Container;
  pendingChildren: unknown;
  current: Fiber;
  pingCache: WeakMap<Wakeable, Set<unknown>> | Map<Wakeable, Set<unknown>> | null;
  timeoutHandle: TimeoutHandle | NoTimeout;
  cancelPendingCommit: null | (() => void);
  suspendedCommitLanes: Lanes;
  context: Object | null;
  pendingContext: Object | null;
  next: FiberRoot | null;
  callbackNode: unknown;
  callbackPriority: Lane;
  expirationTimes: LaneMap<number>;
  hiddenUpdates: LaneMap<Array<ConcurrentUpdate> | null>;
  pendingLanes: Lanes;
  suspendedLanes: Lanes;
  pingedLanes: Lanes;
  warmLanes: Lanes;
  expiredLanes: Lanes;
  indicatorLanes: Lanes;
  errorRecoveryDisabledLanes: Lanes;
  shellSuspendCounter: number;
  entangledLanes: Lanes;
  entanglements: LaneMap<Lanes>;
  identifierPrefix: string;
  onUncaughtError: (error: unknown, errorInfo: {
    readonly componentStack?: string | null | undefined;
  }) => void;
  onCaughtError: (error: unknown, errorInfo: {
    readonly componentStack?: string | null | undefined;
    readonly errorBoundary?: React.ComponentType | null | undefined;
  }) => void;
  onRecoverableError: (error: unknown, errorInfo: {
    readonly componentStack?: string | null | undefined;
  }) => void;
  onDefaultTransitionIndicator: () => void | (() => void);
  pendingIndicator: null | (() => void);
  suspenseThrottle: number;
  pendingRevealThrottleCutoff: number;
  formState: ReactFormState<unknown, unknown> | null;
  transitionTypes: null | TransitionTypes;
  pendingGestures: null | ScheduledGesture;
  gestureClone: null | Instance;
};
type UpdaterTrackingOnlyFiberRootProperties = {
  memoizedUpdaters: Set<Fiber>;
  pendingUpdatersLaneMap: LaneMap<Set<Fiber>>;
};
export type SuspenseHydrationCallbacks = {
  readonly onHydrated?: (hydrationBoundary: SuspenseInstance | ActivityInstance) => void;
  readonly onDeleted?: (hydrationBoundary: SuspenseInstance | ActivityInstance) => void;
};
type SuspenseCallbackOnlyFiberRootProperties = {
  hydrationCallbacks: null | SuspenseHydrationCallbacks;
};
export type TransitionTracingCallbacks = {
  onTransitionStart?: (transitionName: string, startTime: number) => void;
  onTransitionProgress?: (transitionName: string, startTime: number, currentTime: number, pending: Array<{
    name: null | string;
  }>) => void;
  onTransitionIncomplete?: (transitionName: string, startTime: number, deletions: Array<{
    type: string;
    name?: string | null;
    endTime: number;
  }>) => void;
  onTransitionComplete?: (transitionName: string, startTime: number, endTime: number) => void;
  onMarkerProgress?: (transitionName: string, marker: string, startTime: number, currentTime: number, pending: Array<{
    name: null | string;
  }>) => void;
  onMarkerIncomplete?: (transitionName: string, marker: string, startTime: number, deletions: Array<{
    type: string;
    name?: string | null;
    endTime: number;
  }>) => void;
  onMarkerComplete?: (transitionName: string, marker: string, startTime: number, endTime: number) => void;
};
type TransitionTracingOnlyFiberRootProperties = {
  transitionCallbacks: null | TransitionTracingCallbacks;
  transitionLanes: LaneMap<Set<Transition> | null>;
  incompleteTransitions: Map<Transition, TracingMarkerInstance>;
};
type ProfilerCommitHooksOnlyFiberRootProperties = {
  effectDuration: number;
  passiveEffectDuration: number;
};
export type FiberRoot = BaseFiberRootProperties & SuspenseCallbackOnlyFiberRootProperties & UpdaterTrackingOnlyFiberRootProperties & TransitionTracingOnlyFiberRootProperties & ProfilerCommitHooksOnlyFiberRootProperties & {};
type BasicStateAction<S> = ((arg0: S) => S) | S;
type Dispatch<A> = (arg0: A) => void;
export type Dispatcher = {
  use: <T>(arg0: Usable<T>) => T;
  readContext: <T>(context: ReactContext<T>) => T;
  useState: <S>(initialState: (() => S) | S) => [S, Dispatch<BasicStateAction<S>>];
  useReducer: <S, I, A>(reducer: (arg0: S, arg1: A) => S, initialArg: I, init?: (arg0: I) => S) => [S, Dispatch<A>];
  useContext: <T>(context: ReactContext<T>) => T;
  useRef: <T>(initialValue: T) => {
    current: T;
  };
  useEffect: (create: () => (() => void) | void, deps: Array<unknown> | void | null) => void;
  useEffectEvent: <Args, F extends () => unknown>(callback: F) => F;
  useInsertionEffect: (create: () => (() => void) | void, deps: Array<unknown> | void | null) => void;
  useLayoutEffect: (create: () => (() => void) | void, deps: Array<unknown> | void | null) => void;
  useCallback: <T>(callback: T, deps: Array<unknown> | void | null) => T;
  useMemo: <T>(nextCreate: () => T, deps: Array<unknown> | void | null) => T;
  useImperativeHandle: <T>(ref: {
    current: T | null;
  } | ((inst: T | null) => unknown) | null | void, create: () => T, deps: Array<unknown> | void | null) => void;
  useDebugValue: <T>(value: T, formatterFn: ((value: T) => unknown) | null | undefined) => void;
  useDeferredValue: <T>(value: T, initialValue?: T) => T;
  useTransition: () => [boolean, (callback: () => void, options?: StartTransitionOptions) => void];
  useSyncExternalStore: <T>(subscribe: (arg0: () => void) => () => void, getSnapshot: () => T, getServerSnapshot?: () => T) => T;
  useId: () => string;
  useMemoCache: (size: number) => Array<unknown>;
  useHostTransitionStatus: () => TransitionStatus;
  useOptimistic: <S, A>(passthrough: S, reducer: ((arg0: S, arg1: A) => S) | null | undefined) => [S, (arg0: A) => void];
  useFormState: <S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink?: string) => [Awaited<S>, (arg0: P) => void, boolean];
  useActionState: <S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink?: string) => [Awaited<S>, (arg0: P) => void, boolean];
};
export type LaneStorage = WeakMap<Object, unknown>;
export type CacheCall = (fn: Function, args: ReadonlyArray<unknown>) => unknown;
export type AsyncDispatcher = {
  cache?: CacheCall;
  getCacheForType?: <T>(resourceType: () => T) => T;
  cacheSignal?: () => null | AbortSignal;
  addToLedger?: (ledger: Ledger<never>, entry: unknown) => void;
  getOwner: () => null | Fiber | ReactComponentInfo | ComponentStackNode;
};