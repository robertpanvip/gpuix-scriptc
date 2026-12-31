import type { ReactContext, StartTransitionOptions, Usable, Thenable, RejectedThenable, Awaited } from "shared/ReactTypes";
import type { Fiber, FiberRoot, Dispatcher, HookType, MemoCache } from "./ReactInternalTypes";
import type { Lanes, Lane } from "./ReactFiberLane";
import type { HookFlags } from "./ReactHookEffectTags";
import type { Flags } from "./ReactFiberFlags";
import type { TransitionStatus } from "./ReactFiberConfig";
import type { ScheduledGesture } from "./ReactFiberGestureScheduler";
import { HostTransitionContext, NotPendingTransition as NoPendingHostTransition, setCurrentUpdatePriority, getCurrentUpdatePriority } from "./ReactFiberConfig";
import ReactSharedInternals from "shared/ReactSharedInternals";
import { enableSchedulingProfiler, enableTransitionTracing, enableNoCloningMemoCache, enableViewTransition, enableGestureTransition } from "shared/ReactFeatureFlags";
import { REACT_CONTEXT_TYPE, REACT_RECOVERABLE_TYPE, REACT_MEMO_CACHE_SENTINEL } from "shared/ReactSymbols";
import { NoMode, StrictEffectsMode, StrictLegacyMode } from "./ReactTypeOfMode";
import { NoLane, SyncLane, OffscreenLane, DeferredLane, NoLanes, isSubsetOfLanes, includesBlockingLane, includesOnlyNonUrgentLanes, mergeLanes, removeLanes, intersectLanes, isTransitionLane, markRootEntangled, includesSomeLane, isGestureRender, GestureLane, UpdateLanes } from "./ReactFiberLane";
import { ContinuousEventPriority, higherEventPriority } from "./ReactEventPriorities";
import { readContext, checkIfContextChanged } from "./ReactFiberNewContext";
import { HostComponent } from "./ReactWorkTags";
import { LayoutStatic as LayoutStaticEffect, Passive as PassiveEffect, PassiveStatic as PassiveStaticEffect, StaticMask as StaticMaskEffect, Update as UpdateEffect, StoreConsistency, MountLayoutDev as MountLayoutDevEffect, MountPassiveDev as MountPassiveDevEffect, FormReset } from "./ReactFiberFlags";
import { NoFlags as HookNoFlags, HasEffect as HookHasEffect, Layout as HookLayout, Passive as HookPassive, Insertion as HookInsertion } from "./ReactHookEffectTags";
import { getWorkInProgressRoot, getWorkInProgressRootRenderLanes, isHiddenUpdateInRender, scheduleUpdateOnFiber, requestUpdateLane, requestDeferredLane, markSkippedUpdateLanes, isInvalidExecutionContextForEventFunction } from "./ReactFiberWorkLoop";
import getComponentNameFromFiber from "react-reconciler/src/getComponentNameFromFiber";
import is from "shared/objectIs";
import isArray from "shared/isArray";
import { markWorkInProgressReceivedUpdate, checkIfWorkInProgressReceivedUpdate } from "./ReactFiberBeginWork";
import { getIsHydrating, tryToClaimNextHydratableFormMarkerInstance } from "./ReactFiberHydrationContext";
import { markStateUpdateScheduled, setIsStrictModeForDevtools } from "./ReactFiberDevToolsHook";
import { startUpdateTimerByLane, startHostActionTimer } from "./ReactProfilerTimer";
import { enqueueConcurrentHookUpdate, enqueueConcurrentHookUpdateAndEagerlyBailout, enqueueConcurrentRenderForLane, getConcurrentlyUpdatedLanesForRoot } from "./ReactFiberConcurrentUpdates";
import { getTreeId } from "./ReactFiberTreeContext";
import { now } from "./Scheduler";
import { trackUsedThenable, checkIfUseWrappedInTryCatch, checkIfUseWasUsedBefore, createThenableState, SuspenseException, SuspenseActionException } from "./ReactFiberThenable";
import type { ThenableState } from "./ReactFiberThenable";
import type { Transition } from "react/src/ReactStartTransition";
import { peekEntangledActionLane, peekEntangledActionThenable, chainThenableValue } from "./ReactFiberAsyncAction";
import { requestTransitionLane } from "./ReactFiberRootScheduler";
import { isCurrentTreeHidden } from "./ReactFiberHiddenContext";
import { requestCurrentTransition } from "./ReactFiberTransition";
import { callComponentInDEV } from "./ReactFiberCallUserSpace";
import { scheduleGesture } from "./ReactFiberGestureScheduler";
export type Update<S, A> = {
  lane: Lane;
  revertLane: Lane;
  action: A;
  hasEagerState: boolean;
  eagerState: S | null;
  next: Update<S, A>;
  gesture: null | ScheduledGesture;
};
export type UpdateQueue<S, A> = {
  pending: Update<S, A> | null;
  lanes: Lanes;
  dispatch: ((arg0: A) => unknown) | null;
  lastRenderedReducer: ((arg0: S, arg1: A) => S) | null;
  lastRenderedState: S | null;
};
let didWarnAboutMismatchedHooksForComponent;
let didWarnUncachedGetSnapshot: void | true;
let didWarnAboutUseWrappedInTryCatch;
let didWarnAboutAsyncClientComponent;
let didWarnAboutUseFormState;

export type Hook = {
  memoizedState: unknown;
  baseState: unknown;
  baseQueue: Update<unknown, unknown> | null;
  queue: unknown;
  next: Hook | null;
};
type EffectInstance = {
  destroy: void | (() => void);
};
export type Effect = {
  tag: HookFlags;
  inst: EffectInstance;
  create: () => (() => void) | void;
  deps: Array<unknown> | void | null;
  next: Effect | null;
};
type StoreInstance<T> = {
  value: T;
  getSnapshot: () => T;
};
type StoreConsistencyCheck<T> = {
  value: T;
  getSnapshot: () => T;
};
type EventFunctionPayload<Args, Return, F> = {
  ref: {
    eventFn: F;
    impl: F;
  };
  nextImpl: F;
};
export type FunctionComponentUpdateQueue = {
  lastEffect: Effect | null;
  effectCount: number;
  events: Array<EventFunctionPayload<unknown, unknown, unknown>> | null;
  stores: Array<StoreConsistencyCheck<unknown>> | null;
  memoCache: MemoCache | null;
};
type BasicStateAction<S> = ((arg0: S) => S) | S;
type Dispatch<A> = (arg0: A) => void;
let renderLanes: Lanes = NoLanes;
let currentlyRenderingFiber: Fiber | null = null;
let currentHook: Hook | null = null;
let workInProgressHook: Hook | null = null;
let didScheduleRenderPhaseUpdate: boolean = false;
let didSkipUpdateOrChangeState: boolean = false;
let didScheduleRenderPhaseUpdateDuringThisPass: boolean = false;
let shouldDoubleInvokeUserFnsInHooksDEV: boolean = false;
let localIdCounter: number = 0;
let thenableIndexCounter: number = 0;
let thenableState: ThenableState | null = null;
let globalClientIdCounter: number = 0;
const RE_RENDER_LIMIT = 25;
let currentHookNameInDev: HookType | null | undefined = null;
let hookTypesDev: Array<HookType> | null = null;
const devHookState = { hookTypesUpdateIndexDev: -1 };
let ignorePreviousDependencies: boolean = false;
function mountHookTypesDev(): void {
  
}
function updateHookTypesDev(): void {
  
}
function checkDepsAreArrayDev(deps: unknown): void {
  
}
function warnOnHookMismatchInDev(currentHookName: HookType): void {
  
}
function warnOnUseFormStateInDev(): void {
  
}
function warnIfAsyncClientComponent(Component: Function) {
  
}
function throwInvalidHookError() {
  throw new Error("Invalid hook call. Hooks can only be called inside of the body of a function component. This could happen for" + " one of the following reasons:\n" + "1. You might have mismatching versions of React and the renderer (such as React DOM)\n" + "2. You might be breaking the Rules of Hooks\n" + "3. You might have more than one copy of React in the same app\n" + "See https://react.dev/link/invalid-hook-call for tips about how to debug and fix this problem.");
}
function areHookInputsEqual(nextDeps: Array<unknown>, prevDeps: Array<unknown> | null): boolean {
  
  if (prevDeps === null) {
    
    return false;
  }
  
  for (let i = 0; i < prevDeps.length && i < nextDeps.length; i++) {
    if (is(nextDeps[i], prevDeps[i])) {
      continue;
    }
    return false;
  }
  return true;
}
export function renderWithHooks<Props, SecondArg>(current: Fiber | null, workInProgress: Fiber, Component: (p: Props, arg: SecondArg) => unknown, props: Props, secondArg: SecondArg, nextRenderLanes: Lanes): unknown {
  renderLanes = nextRenderLanes;
  currentlyRenderingFiber = workInProgress;
  didSkipUpdateOrChangeState = false;
  
  workInProgress.memoizedState = null;
  workInProgress.updateQueue = null;
  workInProgress.functionComponentUpdateQueue = null;
  workInProgress.lanes = NoLanes;
  {
    ReactSharedInternals.H = current === null || current.memoizedState === null ? HooksDispatcherOnMount : HooksDispatcherOnUpdate;
  }
  const shouldDoubleRenderDEV = false;
  shouldDoubleInvokeUserFnsInHooksDEV = shouldDoubleRenderDEV;
  let children = (Component(props, secondArg));
  shouldDoubleInvokeUserFnsInHooksDEV = false;
  if (didScheduleRenderPhaseUpdateDuringThisPass) {
    children = renderWithHooksAgain(workInProgress, Component, props, secondArg);
  }
  if (shouldDoubleRenderDEV) {
    setIsStrictModeForDevtools(true);
    try {
      children = renderWithHooksAgain(workInProgress, Component, props, secondArg);
    } finally {
      setIsStrictModeForDevtools(false);
    }
  }
  finishRenderingHooks(current, workInProgress, Component);
  return children;
}
function finishRenderingHooks<Props, SecondArg>(current: Fiber | null, workInProgress: Fiber, Component: (p: Props, arg: SecondArg) => unknown): void {
  
  ReactSharedInternals.H = ContextOnlyDispatcher;
  const didRenderTooFewHooks = currentHook !== null && currentHook.next !== null;
  renderLanes = NoLanes;
  currentlyRenderingFiber = null as Fiber | null;
  currentHook = null;
  workInProgressHook = null;
  
  didScheduleRenderPhaseUpdate = false;
  thenableIndexCounter = 0;
  thenableState = null;
  if (didRenderTooFewHooks) {
    throw new Error("Rendered fewer hooks than expected. This may be caused by an accidental " + "early return statement.");
  }
  if (current !== null) {
    if (!checkIfWorkInProgressReceivedUpdate()) {
      const currentDependencies = current.dependencies;
      if (currentDependencies !== null && checkIfContextChanged(currentDependencies)) {
        markWorkInProgressReceivedUpdate();
      }
    }
  }
  
}
export function replaySuspendedComponentWithHooks<Props, SecondArg>(current: Fiber | null, workInProgress: Fiber, Component: (p: Props, arg: SecondArg) => unknown, props: Props, secondArg: SecondArg): unknown {
  
  workInProgress.updateQueue = null;
  workInProgress.functionComponentUpdateQueue = null;
  const children = renderWithHooksAgain(workInProgress, Component, props, secondArg);
  finishRenderingHooks(current, workInProgress, Component);
  return children;
}
function renderWithHooksAgain<Props, SecondArg>(workInProgress: Fiber, Component: (p: Props, arg: SecondArg) => unknown, props: Props, secondArg: SecondArg): unknown {
  currentlyRenderingFiber = workInProgress;
  let numberOfReRenders: number = 0;
  let children;
  do {
    if (didScheduleRenderPhaseUpdateDuringThisPass) {
      thenableState = null;
    }
    thenableIndexCounter = 0;
    didScheduleRenderPhaseUpdateDuringThisPass = false;
    if (numberOfReRenders >= RE_RENDER_LIMIT) {
      throw new Error("Too many re-renders. React limits the number of renders to prevent " + "an infinite loop.");
    }
    numberOfReRenders += 1;
    
    currentHook = null;
    workInProgressHook = null;
    if (workInProgress.functionComponentUpdateQueue !== null) {
      resetFunctionComponentUpdateQueue(workInProgress.functionComponentUpdateQueue);
    }
    
    ReactSharedInternals.H = (HooksDispatcherOnRerender);
    children = (Component(props, secondArg));
  } while (didScheduleRenderPhaseUpdateDuringThisPass);
  return children;
}
export function renderTransitionAwareHostComponentWithHooks(current: Fiber | null, workInProgress: Fiber, lanes: Lanes): TransitionStatus {
  return (renderWithHooks(current, workInProgress, TransitionAwareHostComponent, null, null, lanes) as number);
}
export function TransitionAwareHostComponent(): TransitionStatus {
  const dispatcher: unknown = ReactSharedInternals.H;
  const [maybeThenable] = (dispatcher as { useState: (...args: Array<unknown>) => [unknown, unknown] }).useState();
  let nextState;
  if (typeof (maybeThenable as { then: unknown }).then === "function") {
    const thenable: Thenable<TransitionStatus> = maybeThenable as Thenable<number>;
    nextState = useThenable(thenable);
  } else {
    const status: TransitionStatus = maybeThenable as TransitionStatus;
    nextState = status;
  }
  const [nextResetState] = (dispatcher as { useState: (...args: Array<unknown>) => [unknown, unknown] }).useState();
  const prevResetState = currentHook !== null ? currentHook.memoizedState : null;
  if (prevResetState !== nextResetState) {
    currentlyRenderingFiber!.flags = currentlyRenderingFiber!.flags | FormReset;
  }
  return nextState;
}
export function checkDidRenderIdHook(): boolean {
  const didRenderIdHook = localIdCounter !== 0;
  localIdCounter = 0;
  return didRenderIdHook;
}
function getLanesUpdatedDuringRender(): Lanes {
  const root = getWorkInProgressRoot();
  return root !== null ? getConcurrentlyUpdatedLanesForRoot(root) : NoLanes;
}
export function bailoutHooks(current: Fiber, workInProgress: Fiber, lanes: Lanes): void {
  workInProgress.updateQueue = current.updateQueue;
  workInProgress.functionComponentUpdateQueue = current.functionComponentUpdateQueue;
  {
    workInProgress.flags &= ~(PassiveEffect | UpdateEffect);
  }
  if (!didSkipUpdateOrChangeState) {
    current.lanes = removeLanes(current.lanes, removeLanes(lanes, getLanesUpdatedDuringRender()));
  }
}
export function resetHooksAfterThrow(): void {
  currentlyRenderingFiber = null as Fiber | null;
  ReactSharedInternals.H = ContextOnlyDispatcher;
}
export function resetHooksOnUnwind(workInProgress: Fiber): void {
  if (didScheduleRenderPhaseUpdate) {
    let hook: Hook | null = (workInProgress.memoizedState as Hook | null);
    while (hook !== null) {
      const queue = hook.queue;
      if (queue !== null) {
        (queue! as Record<string | symbol, unknown>).pending = null;
      }
      hook = hook.next;
    }
    didScheduleRenderPhaseUpdate = false;
  }
  renderLanes = NoLanes;
  currentlyRenderingFiber = null as Fiber | null;
  currentHook = null;
  workInProgressHook = null;
  
  didScheduleRenderPhaseUpdateDuringThisPass = false;
  localIdCounter = 0;
  thenableIndexCounter = 0;
  thenableState = null;
}
function mountWorkInProgressHook(): Hook {
  const hook: Hook = {
    memoizedState: null,
    baseState: null,
    baseQueue: null,
    queue: null,
    next: null
  };
  if (workInProgressHook === null) {
    currentlyRenderingFiber!.memoizedState = workInProgressHook = hook;
  } else {
    workInProgressHook = workInProgressHook.next = hook;
  }
  return workInProgressHook;
}
function updateWorkInProgressHook(): Hook {
  let nextCurrentHook: null | Hook;
  if (currentHook === null) {
    const current = currentlyRenderingFiber!.alternate;
    if (current !== null) {
      nextCurrentHook = (current.memoizedState as Hook | null);
    } else {
      nextCurrentHook = null;
    }
  } else {
    nextCurrentHook = currentHook.next;
  }
  let nextWorkInProgressHook: null | Hook;
  if (workInProgressHook === null) {
    nextWorkInProgressHook = (currentlyRenderingFiber!.memoizedState as Hook | null);
  } else {
    nextWorkInProgressHook = workInProgressHook.next;
  }
  if (nextWorkInProgressHook !== null) {
    workInProgressHook = nextWorkInProgressHook;
    nextWorkInProgressHook = workInProgressHook.next;
    currentHook = nextCurrentHook;
  } else {
    if (nextCurrentHook === null) {
      const currentFiber = currentlyRenderingFiber!.alternate;
      if (currentFiber === null) {
        throw new Error("Update hook called on initial render. This is likely a bug in React. Please file an issue.");
      } else {
        throw new Error("Rendered more hooks than during the previous render.");
      }
    }
    currentHook = nextCurrentHook;
    const newHook: Hook = {
      memoizedState: currentHook.memoizedState,
      baseState: currentHook.baseState,
      baseQueue: currentHook.baseQueue,
      queue: currentHook.queue,
      next: null
    };
    if (workInProgressHook === null) {
      currentlyRenderingFiber!.memoizedState = workInProgressHook = newHook;
    } else {
      workInProgressHook = workInProgressHook.next = newHook;
    }
  }
  return workInProgressHook;
}
function createFunctionComponentUpdateQueue(): FunctionComponentUpdateQueue {
  return {
    lastEffect: null,
    effectCount: 0,
    events: null,
    stores: null,
    memoCache: null
  };
}
function resetFunctionComponentUpdateQueue(updateQueue: FunctionComponentUpdateQueue): void {
  updateQueue.lastEffect = null;
  updateQueue.effectCount = 0;
  updateQueue.events = null;
  updateQueue.stores = null;
  if (updateQueue.memoCache != null) {
    updateQueue.memoCache.index = 0;
  }
}
function useThenable<T>(thenable: Thenable<T>): T {
  const index = thenableIndexCounter;
  thenableIndexCounter += 1;
  if (thenableState === null) {
    thenableState = createThenableState();
  }
  const result = trackUsedThenable(thenableState, thenable, index, (null));
  const workInProgressFiber = currentlyRenderingFiber;
  const nextWorkInProgressHook = workInProgressHook === null ? workInProgressFiber!.memoizedState : workInProgressHook.next;
  if (nextWorkInProgressHook !== null) {} else {
    const currentFiber = workInProgressFiber!.alternate;
    {
      ReactSharedInternals.H = currentFiber === null || currentFiber.memoizedState === null ? HooksDispatcherOnMount : HooksDispatcherOnUpdate;
    }
  }
  return result;
}
function use<T>(usable: Usable<T>): T {
  if (usable !== null && typeof usable === "object") {
    if (typeof (usable as Record<string | symbol, unknown>).then === "function") {
      const thenable: Thenable<T> = usable as Thenable<T>;
      return useThenable(thenable);
    } else if ((usable as Record<string | symbol, unknown>).$$typeof === REACT_RECOVERABLE_TYPE) {
      return undefined as T;
    } else if ((usable as Record<string | symbol, unknown>).$$typeof === REACT_CONTEXT_TYPE) {
      const context: ReactContext<T> = usable as ReactContext<T>;
      return readContext(context);
    }
  }
  throw new Error("An unsupported type was passed to use(): " + String(usable));
}
function useMemoCache(size: number): Array<unknown> {
  let memoCache: unknown = null;
  let updateQueue: FunctionComponentUpdateQueue | null = currentlyRenderingFiber!.functionComponentUpdateQueue;
  if (updateQueue !== null) {
    memoCache = updateQueue.memoCache;
  }
  if (memoCache == null) {
    const current: Fiber | null = currentlyRenderingFiber!.alternate;
    if (current !== null) {
      const currentUpdateQueue: FunctionComponentUpdateQueue | null = current.functionComponentUpdateQueue;
      if (currentUpdateQueue !== null) {
        const currentMemoCache: MemoCache | null | undefined = currentUpdateQueue.memoCache;
        if (currentMemoCache != null) {
          memoCache = {
            data: enableNoCloningMemoCache ? currentMemoCache.data : currentMemoCache.data.map(array => array.slice()),
            index: 0 as number
          };
        }
      }
    }
  }
  if (memoCache == null) {
    memoCache = {
      data: [],
      index: 0 as number
    };
  }
  if (updateQueue === null) {
    updateQueue = createFunctionComponentUpdateQueue();
    currentlyRenderingFiber!.functionComponentUpdateQueue = updateQueue;
  }
  updateQueue.memoCache = (memoCache as MemoCache | null);
  let data: Array<unknown> = (memoCache as { data: Array<unknown> }).data[(memoCache as { index: number }).index] as Array<unknown>;
  if (data === undefined || false) {
    const fresh: Array<unknown> = [];
    for (let i = 0; i < size; i++) {
      fresh.push(REACT_MEMO_CACHE_SENTINEL);
    }
    (memoCache as { data: Array<unknown> }).data[(memoCache as { index: number }).index] = fresh;
    data = fresh;
  } else if (data.length !== size) {
    
  }
  (memoCache as { index: number }).index = ((memoCache as { index: number }).index + 1);
  return data;
}
function basicStateReducer(state: unknown, action: unknown): unknown {
  return typeof action === "function" ? action(state) : action;
}
function mountReducer<S, I, A>(reducer: (arg0: S, arg1: A) => S, initialArg: I, init?: (arg0: I) => S): [S, Dispatch<A>] {
  const hook = mountWorkInProgressHook();
  let initialState;
  if (init !== undefined) {
    initialState = init(initialArg);
    if (shouldDoubleInvokeUserFnsInHooksDEV) {
      setIsStrictModeForDevtools(true);
      try {
        init(initialArg);
      } finally {
        setIsStrictModeForDevtools(false);
      }
    }
  } else {
    initialState = initialArg as unknown as S;
  }
  hook.memoizedState = hook.baseState = initialState;
  const queue: UpdateQueue<S, A> = (({
    pending: null,
    lanes: NoLanes,
    dispatch: null,
    lastRenderedReducer: reducer,
    lastRenderedState: initialState as unknown
  } as S | null) as UpdateQueue<S, A>);
  hook.queue = queue;
  const fiber = currentlyRenderingFiber;
  const dispatch: Dispatch<A> = (action: A): void => {
    dispatchReducerAction((fiber as Fiber), queue, action);
  };
  queue.dispatch = dispatch;
  return (([hook.memoizedState, dispatch] as S) as [S, Dispatch<A>]);
}
function updateReducer<S, I, A>(reducer: (arg0: S, arg1: A) => S, initialArg: I, init?: (arg0: I) => S): [S, Dispatch<A>] {
  const hook = updateWorkInProgressHook();
  return updateReducerImpl(hook, currentHook as unknown as Hook, reducer);
}
function updateReducerImpl<S, A>(hook: Hook, current: Hook, reducer: (arg0: S, arg1: A) => S): [S, Dispatch<A>] {
  const queue = hook.queue;
  if (queue === null) {
    throw new Error("Should have a queue. You are likely calling Hooks conditionally, " + "which is not allowed. (https://react.dev/link/invalid-hook-call)");
  }
  (queue! as Record<string | symbol, unknown>).lastRenderedReducer = reducer;
  let baseQueue = hook.baseQueue;
  const pendingQueue = (queue! as Record<string | symbol, unknown>).pending;
  if (pendingQueue !== null) {
    if (baseQueue !== null) {
      const baseFirst = baseQueue.next;
      const pendingFirst = (pendingQueue! as Record<string | symbol, unknown>).next;
      baseQueue.next = (pendingFirst as Update<unknown, unknown>);
      (pendingQueue! as Record<string | symbol, unknown>).next = baseFirst;
    }
    
    current.baseQueue = (baseQueue = pendingQueue as Update<unknown, unknown> | null);
    (queue! as Record<string | symbol, unknown>).pending = null;
  }
  const baseState = hook.baseState;
  if (baseQueue === null) {
    hook.memoizedState = baseState;
  } else {
    const first = baseQueue.next;
    let newState = baseState;
    let newBaseState: unknown = null;
    let newBaseQueueFirst: unknown = null;
    let newBaseQueueLast: Update<S, A> | null = null;
    let update = first;
    let didReadFromEntangledAsyncAction = false;
    let updateCount = 0;
    let noOpUpdateCount = 0;
    do {
      updateCount++;
      const updateLane = removeLanes(update.lane, OffscreenLane);
      const isHiddenUpdate = updateLane !== update.lane;
      let shouldSkipUpdate = isHiddenUpdate ? !isHiddenUpdateInRender(updateLane) : !isSubsetOfLanes(renderLanes, updateLane);
      if (enableGestureTransition && updateLane === GestureLane) {
        const scheduledGesture = update.gesture;
        if (scheduledGesture !== null) {
          if (scheduledGesture.count === 0 && !scheduledGesture.committing) {
            update = update.next;
            continue;
          } else if (!isGestureRender(renderLanes)) {
            shouldSkipUpdate = true;
          } else {
            const root: FiberRoot | null = getWorkInProgressRoot();
            if (root === null) {
              throw new Error("Expected a work-in-progress root. This is a bug in React. Please file an issue.");
            }
            shouldSkipUpdate = root.pendingGestures !== scheduledGesture;
          }
        }
      }
      if (shouldSkipUpdate && updateLane === SyncLane && update.revertLane !== NoLane && isSubsetOfLanes(renderLanes, update.revertLane)) {
        shouldSkipUpdate = false;
      }
      if (shouldSkipUpdate) {
        const clone: Update<S, A> = (({
          lane: updateLane,
          revertLane: update.revertLane,
          gesture: update.gesture,
          action: update.action,
          hasEagerState: update.hasEagerState,
          eagerState: update.eagerState,
          next: null as unknown
        } as A) as Update<S, A>);
        if (newBaseQueueLast === null) {
          newBaseQueueFirst = newBaseQueueLast = clone;
          newBaseState = newState;
        } else {
          newBaseQueueLast = newBaseQueueLast.next = (clone as never);
        }
        currentlyRenderingFiber!.lanes = mergeLanes(currentlyRenderingFiber!.lanes, updateLane);
        markSkippedUpdateLanes(updateLane);
      } else {
        const revertLane = update.revertLane;
        if (revertLane === NoLane) {
          if (newBaseQueueLast !== null) {
            const clone: Update<S, A> = (({
              lane: NoLane,
              revertLane: NoLane,
              gesture: null,
              action: update.action,
              hasEagerState: update.hasEagerState,
              eagerState: update.eagerState,
              next: null as unknown
            } as A) as Update<S, A>);
            newBaseQueueLast = newBaseQueueLast.next = (clone as never);
          }
          if (updateLane === peekEntangledActionLane()) {
            didReadFromEntangledAsyncAction = true;
          }
        } else {
          if (isSubsetOfLanes(renderLanes, revertLane)) {
            update = update.next;
            if (revertLane === peekEntangledActionLane()) {
              const entangledActionThenable = peekEntangledActionThenable();
              if (entangledActionThenable !== null) {
                throw entangledActionThenable;
              }
            }
            continue;
          } else {
            const clone: Update<S, A> = (({
              lane: NoLane,
              revertLane: update.revertLane,
              gesture: null,
              action: update.action,
              hasEagerState: update.hasEagerState,
              eagerState: update.eagerState,
              next: null as unknown
            } as A) as Update<S, A>);
            if (newBaseQueueLast === null) {
              newBaseQueueFirst = newBaseQueueLast = clone;
              newBaseState = newState;
            } else {
              newBaseQueueLast = newBaseQueueLast.next = (clone as never);
            }
            currentlyRenderingFiber!.lanes = mergeLanes(currentlyRenderingFiber!.lanes, revertLane);
            markSkippedUpdateLanes(revertLane);
          }
        }
        const action = update.action;
        if (shouldDoubleInvokeUserFnsInHooksDEV) {
          reducer((newState as S), (action as A));
        }
        const prevState = newState;
        if (update.hasEagerState) {
          newState = update.eagerState as unknown as S;
        } else {
          newState = reducer((newState as S), (action as A));
        }
        if (revertLane === NoLane && reducer as unknown === basicStateReducer && is(prevState, newState)) {
          noOpUpdateCount++;
        }
      }
      update = update.next;
    } while (update !== null && update !== first);
    if (newBaseQueueLast === null) {
      newBaseState = newState;
    } else {
      newBaseQueueLast.next = newBaseQueueFirst as Update<S, A>;
    }
    if (noOpUpdateCount === updateCount) {
      current.baseQueue = null;
    } else {
      didSkipUpdateOrChangeState = true;
    }
    if (!is(newState, hook.memoizedState)) {
      markWorkInProgressReceivedUpdate();
      if (didReadFromEntangledAsyncAction) {
        const entangledActionThenable = peekEntangledActionThenable();
        if (entangledActionThenable !== null) {
          throw entangledActionThenable;
        }
      }
    }
    hook.memoizedState = newState;
    hook.baseState = newBaseState;
    hook.baseQueue = newBaseQueueLast;
    (queue! as Record<string | symbol, unknown>).lastRenderedState = newState;
  }
  if (baseQueue === null) {
    (queue! as Record<string | symbol, unknown>).lanes = intersectLanes(((queue! as Record<string | symbol, unknown>).lanes as number), getLanesUpdatedDuringRender());
  }
  const dispatch: Dispatch<A> = (queue! as Record<string | symbol, unknown>).dispatch as Dispatch<A>;
  return (([hook.memoizedState, dispatch] as S) as [S, Dispatch<A>]);
}
function rerenderReducer<S, I, A>(reducer: (arg0: S, arg1: A) => S, initialArg: I, init?: (arg0: I) => S): [S, Dispatch<A>] {
  const hook = updateWorkInProgressHook();
  const queue = hook.queue;
  if (queue === null) {
    throw new Error("Should have a queue. You are likely calling Hooks conditionally, " + "which is not allowed. (https://react.dev/link/invalid-hook-call)");
  }
  (queue! as Record<string | symbol, unknown>).lastRenderedReducer = reducer;
  const dispatch: Dispatch<A> = (queue! as Record<string | symbol, unknown>).dispatch as Dispatch<A>;
  const lastRenderPhaseUpdate = (queue! as Record<string | symbol, unknown>).pending;
  let newState = hook.memoizedState;
  if (lastRenderPhaseUpdate !== null) {
    (queue! as Record<string | symbol, unknown>).pending = null;
    const firstRenderPhaseUpdate = (lastRenderPhaseUpdate! as Record<string | symbol, unknown>).next;
    let update = firstRenderPhaseUpdate;
    do {
      const action = (update as Record<string | symbol, unknown>).action;
      newState = reducer((newState as S), (action as A));
      const baseQueueLast = hook.baseQueue;
      if (baseQueueLast !== null) {
        const clone: Update<S, A> = ({
          lane: NoLane,
          revertLane: NoLane,
          gesture: null,
          action,
          hasEagerState: (update as Record<string | symbol, unknown>).hasEagerState,
          eagerState: (update as Record<string | symbol, unknown>).eagerState,
          next: null as unknown
        } as Update<S, A>);
        clone.next = (baseQueueLast.next as Update<S, A>);
        baseQueueLast.next = clone;
        hook.baseQueue = clone;
      }
      update = (update as Record<string | symbol, unknown>).next;
    } while (update !== firstRenderPhaseUpdate);
    if (!is(newState, hook.memoizedState)) {
      markWorkInProgressReceivedUpdate();
    }
    hook.memoizedState = newState;
    if (hook.baseQueue === null) {
      hook.baseState = newState;
    }
    (queue! as Record<string | symbol, unknown>).lastRenderedState = newState;
    const current = currentlyRenderingFiber!.alternate;
    if (current !== null) {
      current.lanes = mergeLanes(current.lanes, renderLanes);
    }
  }
  return (([newState, dispatch] as S) as [S, Dispatch<A>]);
}
function mountSyncExternalStore<T>(subscribe: (arg0: () => void) => () => void, getSnapshot: () => T, getServerSnapshot?: () => T): T {
  const fiber = currentlyRenderingFiber;
  const hook = mountWorkInProgressHook();
  let nextSnapshot;
  const isHydrating = getIsHydrating();
  if (isHydrating) {
    if (getServerSnapshot === undefined) {
      throw new Error("Missing getServerSnapshot, which is required for " + "server-rendered content. Will revert to client rendering.");
    }
    nextSnapshot = getServerSnapshot();
    
  } else {
    nextSnapshot = getSnapshot();
    
    const root: FiberRoot | null = getWorkInProgressRoot();
    if (root === null) {
      throw new Error("Expected a work-in-progress root. This is a bug in React. Please file an issue.");
    }
    const rootRenderLanes = getWorkInProgressRootRenderLanes();
    if (!includesBlockingLane(rootRenderLanes)) {
      pushStoreConsistencyCheck((fiber as Fiber), getSnapshot, nextSnapshot);
    }
  }
  hook.memoizedState = nextSnapshot;
  const inst: StoreInstance<T> = {
    value: nextSnapshot,
    getSnapshot
  };
  hook.queue = inst;
  mountEffect(() => subscribeToStore((fiber as Fiber), inst, subscribe) as void | (() => void), [subscribe]);
  fiber!.flags = fiber!.flags | PassiveEffect;
  pushSimpleEffect(HookHasEffect | HookPassive, createEffectInstance(), () => updateStoreInstance((fiber as Fiber), inst, nextSnapshot, getSnapshot), null);
  return nextSnapshot;
}
function updateSyncExternalStore<T>(subscribe: (arg0: () => void) => () => void, getSnapshot: () => T, getServerSnapshot?: () => T): T {
  const fiber = currentlyRenderingFiber;
  const hook = updateWorkInProgressHook();
  let nextSnapshot;
  const isHydrating = getIsHydrating();
  if (isHydrating) {
    if (getServerSnapshot === undefined) {
      throw new Error("Missing getServerSnapshot, which is required for " + "server-rendered content. Will revert to client rendering.");
    }
    nextSnapshot = getServerSnapshot();
  } else {
    nextSnapshot = getSnapshot();
    
  }
  const prevSnapshot = (currentHook || hook).memoizedState;
  const snapshotChanged = !is(prevSnapshot, nextSnapshot);
  if (snapshotChanged) {
    hook.memoizedState = nextSnapshot;
    markWorkInProgressReceivedUpdate();
  }
  const inst = hook.queue;
  updateEffect(() => subscribeToStore((fiber as Fiber), (inst as StoreInstance<unknown>), subscribe) as void | (() => void), [subscribe]);
  const storeChanged = (inst as { getSnapshot: unknown }).getSnapshot !== getSnapshot || snapshotChanged || workInProgressHook !== null && (((workInProgressHook.memoizedState as { tag: unknown }).tag as number) & HookHasEffect) !== HookNoFlags;
  pushSimpleEffect(storeChanged ? HookHasEffect | HookPassive : HookPassive, createEffectInstance(), () => updateStoreInstance((fiber as Fiber), (inst as StoreInstance<T>), nextSnapshot, getSnapshot), null);
  if (storeChanged) {
    fiber!.flags = fiber!.flags | PassiveEffect;
    const root: FiberRoot | null = getWorkInProgressRoot();
    if (root === null) {
      throw new Error("Expected a work-in-progress root. This is a bug in React. Please file an issue.");
    }
    if (!isHydrating && !includesBlockingLane(renderLanes)) {
      pushStoreConsistencyCheck((fiber as Fiber), getSnapshot, nextSnapshot);
    }
  }
  return nextSnapshot;
}
function pushStoreConsistencyCheck<T>(fiber: Fiber, getSnapshot: () => T, renderedSnapshot: T): void {
  fiber.flags |= StoreConsistency;
  const check: StoreConsistencyCheck<T> = {
    getSnapshot,
    value: renderedSnapshot
  };
  let componentUpdateQueue: null | FunctionComponentUpdateQueue = currentlyRenderingFiber!.functionComponentUpdateQueue;
  if (componentUpdateQueue === null) {
    componentUpdateQueue = createFunctionComponentUpdateQueue();
    currentlyRenderingFiber!.functionComponentUpdateQueue = componentUpdateQueue;
    componentUpdateQueue.stores = [check];
  } else {
    const stores = componentUpdateQueue.stores;
    if (stores === null) {
      componentUpdateQueue.stores = [check];
    } else {
      stores.push(check);
    }
  }
}
function updateStoreInstance<T>(fiber: Fiber, inst: StoreInstance<T>, nextSnapshot: T, getSnapshot: () => T): void {
  inst.value = nextSnapshot;
  inst.getSnapshot = getSnapshot;
  if (checkIfSnapshotChanged(inst)) {
    forceStoreRerender(fiber);
  }
}
function subscribeToStore<T>(fiber: Fiber, inst: StoreInstance<T>, subscribe: (arg0: () => void) => () => void): unknown {
  const handleStoreChange = () => {
    if (checkIfSnapshotChanged(inst)) {
      startUpdateTimerByLane(SyncLane, "updateSyncExternalStore()", fiber);
      forceStoreRerender(fiber);
    }
  };
  return subscribe(handleStoreChange);
}
function checkIfSnapshotChanged<T>(inst: StoreInstance<T>): boolean {
  const latestGetSnapshot = inst.getSnapshot;
  const prevValue = inst.value;
  try {
    const nextValue = latestGetSnapshot();
    return !is(prevValue, nextValue);
  } catch (error) {
    return true;
  }
}
function forceStoreRerender(fiber: Fiber) {
  const root = enqueueConcurrentRenderForLane(fiber, SyncLane);
  if (root !== null) {
    scheduleUpdateOnFiber(root, fiber, SyncLane);
  }
}
function mountStateImpl<S>(initialState: (() => S) | S): Hook {
  const hook = mountWorkInProgressHook();
  if (typeof initialState === "function") {
    const initialStateInitializer = initialState as () => S;
    initialState = initialStateInitializer();
    if (shouldDoubleInvokeUserFnsInHooksDEV) {
      setIsStrictModeForDevtools(true);
      try {
        initialStateInitializer();
      } finally {
        setIsStrictModeForDevtools(false);
      }
    }
  }
  hook.memoizedState = hook.baseState = initialState;
  const queue: UpdateQueue<S, BasicStateAction<S>> = (({
    pending: null,
    lanes: NoLanes,
    dispatch: null,
    lastRenderedReducer: basicStateReducer,
    lastRenderedState: initialState as unknown
  } as unknown as (arg0: S, arg1: BasicStateAction<S>) => S) as unknown as UpdateQueue<S, BasicStateAction<S>>);
  hook.queue = queue;
  return hook;
}
function mountState<S>(initialState: (() => S) | S): [S, Dispatch<BasicStateAction<S>>] {
  const hook = mountStateImpl(initialState);
  const queue = hook.queue;
  const fiber = currentlyRenderingFiber;
  const dispatch: Dispatch<BasicStateAction<S>> = (action: BasicStateAction<S>): void => {
    dispatchSetState((fiber as Fiber), (queue as UpdateQueue<unknown, BasicStateAction<S>>), action);
  };
  (queue as Record<string | symbol, unknown>).dispatch = dispatch;
  return (([hook.memoizedState, dispatch] as S) as [S, Dispatch<BasicStateAction<S>>]);
}
function updateState<S>(initialState: (() => S) | S): [S, Dispatch<BasicStateAction<S>>] {
  return (updateReducer(basicStateReducer, initialState) as [S, Dispatch<BasicStateAction<S>>]);
}
function rerenderState<S>(initialState: (() => S) | S): [S, Dispatch<BasicStateAction<S>>] {
  return (rerenderReducer(basicStateReducer, initialState) as [S, Dispatch<BasicStateAction<S>>]);
}
function mountOptimistic<S, A>(passthrough: S, reducer: ((arg0: S, arg1: A) => S) | null | undefined): [S, (arg0: A) => void] {
  const hook = mountWorkInProgressHook();
  hook.memoizedState = hook.baseState = passthrough;
  const queue: UpdateQueue<S, A> = {
    pending: null,
    lanes: NoLanes,
    dispatch: null,
    lastRenderedReducer: null,
    lastRenderedState: null
  };
  hook.queue = queue;
  const fiber = currentlyRenderingFiber;
  const dispatch: (arg0: A) => void = (action: A): void => {
    dispatchOptimisticSetState((fiber as Fiber), true, queue, action);
  };
  queue.dispatch = dispatch;
  return [passthrough, dispatch];
}
function updateOptimistic<S, A>(passthrough: S, reducer: ((arg0: S, arg1: A) => S) | null | undefined): [S, (arg0: A) => void] {
  const hook = updateWorkInProgressHook();
  return updateOptimisticImpl(hook, currentHook as unknown as Hook, passthrough, reducer);
}
function updateOptimisticImpl<S, A>(hook: Hook, current: Hook | null, passthrough: S, reducer: ((arg0: S, arg1: A) => S) | null | undefined): [S, (arg0: A) => void] {
  hook.baseState = passthrough;
  const resolvedReducer: (arg0: S, arg1: A) => S = typeof reducer === "function" ? reducer : basicStateReducer as (arg0: S, arg1: A) => S;
  return updateReducerImpl(hook, currentHook as unknown as Hook, resolvedReducer);
}
function rerenderOptimistic<S, A>(passthrough: S, reducer: ((arg0: S, arg1: A) => S) | null | undefined): [S, (arg0: A) => void] {
  const hook = updateWorkInProgressHook();
  if (currentHook !== null) {
    return updateOptimisticImpl(hook, currentHook as unknown as Hook, passthrough, reducer);
  }
  hook.baseState = passthrough;
  const dispatch = (hook.queue as { dispatch: (arg0: A) => void }).dispatch;
  return [passthrough, dispatch];
}
type ActionStateQueue<S, P> = {
  state: Awaited<S>;
  dispatch: Dispatch<P>;
  action: ((arg0: Awaited<S>, arg1: P) => S) | null;
  pending: ActionStateQueueNode<S, P> | null;
};
type ActionStateQueueNode<S, P> = {
  payload: P;
  action: (arg0: Awaited<S>, arg1: P) => S;
  next: ActionStateQueueNode<S, P>;
  isTransition: boolean;
  then: (listener: () => void) => void;
  status: "pending" | "rejected" | "fulfilled";
  value: unknown;
  reason: unknown;
  listeners: Array<() => void>;
};
function dispatchActionState<S, P>(fiber: Fiber, actionQueue: ActionStateQueue<S, P>, setPendingState: (arg0: boolean) => void, setState: Dispatch<ActionStateQueueNode<S, P>>, payload: P): void {
  if (isRenderPhaseUpdate(fiber)) {
    throw new Error("Cannot update action state while rendering.");
  }
  const currentAction = actionQueue.action;
  if (currentAction === null) {
    return;
  }
  const actionNode: ActionStateQueueNode<S, P> = ({
    payload,
    action: currentAction,
    next: null as unknown,
    isTransition: true,
    status: "pending",
    value: null,
    reason: null,
    listeners: [],
    then(listener) {
      actionNode.listeners.push(listener);
    }
  } as ActionStateQueueNode<S, P>);
  const prevTransition = ReactSharedInternals.T;
  if (prevTransition !== null) {
    setPendingState(true);
    setState(actionNode);
  } else {
    actionNode.isTransition = false;
    setState(actionNode);
  }
  const last = actionQueue.pending;
  if (last === null) {
    actionNode.next = actionQueue.pending = actionNode;
    runActionStateAction(actionQueue, actionNode);
  } else {
    const first = last.next;
    actionNode.next = first;
    actionQueue.pending = last.next = actionNode;
  }
}
function runActionStateAction<S, P>(actionQueue: ActionStateQueue<S, P>, node: ActionStateQueueNode<S, P>) {
  const action = node.action;
  const payload = node.payload;
  const prevState = actionQueue.state;
  if (node.isTransition) {
    const prevTransition = ReactSharedInternals.T;
    const currentTransition: Transition = {
    types: null,
    gesture: null,
    name: null,
    startTime: -1,
    _updatedFibers: new Set<Fiber>()
  };
    if (enableViewTransition) {
      currentTransition.types = prevTransition !== null ? prevTransition.types : null;
    }
    if (enableGestureTransition) {
      currentTransition.gesture = null;
    }
    if (enableTransitionTracing) {
      currentTransition.name = null;
      currentTransition.startTime = -1;
    }
    
    ReactSharedInternals.T = currentTransition;
    try {
      const returnValue = action(prevState, payload);
      const onStartTransitionFinish = ReactSharedInternals.S;
      if (onStartTransitionFinish !== null) {
        onStartTransitionFinish(currentTransition, returnValue);
      }
      handleActionReturnValue(actionQueue, node, returnValue);
    } catch (error) {
      onActionError(actionQueue, node, error);
    } finally {
      if (prevTransition !== null && currentTransition.types !== null) {
        
        prevTransition.types = currentTransition.types;
      }
      ReactSharedInternals.T = prevTransition;
      
    }
  } else {
    try {
      const returnValue = action(prevState, payload);
      handleActionReturnValue(actionQueue, node, returnValue);
    } catch (error) {
      onActionError(actionQueue, node, error);
    }
  }
}
function handleActionReturnValue<S, P>(actionQueue: ActionStateQueue<S, P>, node: ActionStateQueueNode<S, P>, returnValue: unknown) {
  if (returnValue !== null && typeof returnValue === "object" && typeof (returnValue as DynamicValue).then === "function") {
    const thenable = returnValue as unknown as Thenable<Awaited<S>>;
    
    (thenable as { then: (...args: Array<unknown>) => unknown }).then((nextState: Awaited<S>) => {
      onActionSuccess(actionQueue, node, nextState);
    }, (error: unknown) => onActionError(actionQueue, node, error));
    
  } else {
    const nextState = returnValue as unknown as Awaited<S>;
    onActionSuccess(actionQueue, node, nextState);
  }
}
function onActionSuccess<S, P>(actionQueue: ActionStateQueue<S, P>, actionNode: ActionStateQueueNode<S, P>, nextState: Awaited<S>) {
  actionNode.status = "fulfilled";
  actionNode.value = nextState;
  notifyActionListeners(actionNode);
  actionQueue.state = nextState;
  const last = actionQueue.pending;
  if (last !== null) {
    const first = last.next;
    if (first === last) {
      actionQueue.pending = null;
    } else {
      const next = first.next;
      last.next = next;
      runActionStateAction(actionQueue, next);
    }
  }
}
function onActionError<S, P>(actionQueue: ActionStateQueue<S, P>, actionNode: ActionStateQueueNode<S, P>, error: unknown) {
  const last = actionQueue.pending;
  actionQueue.pending = null;
  if (last !== null) {
    const first = last.next;
    do {
      actionNode.status = "rejected";
      actionNode.reason = error;
      notifyActionListeners(actionNode);
      actionNode = actionNode.next;
    } while (actionNode !== first);
  }
  actionQueue.action = null;
}
function notifyActionListeners<S, P>(actionNode: ActionStateQueueNode<S, P>) {
  const listeners = actionNode.listeners;
  for (let i = 0; i < listeners.length; i++) {
    const listener = listeners[i];
    listener();
  }
}
function actionStateReducer<S>(oldState: S, newState: S): S {
  return newState;
}
function mountActionState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialStateProp: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
  let initialState: Awaited<S> = initialStateProp;
  if (getIsHydrating()) {
    const root: FiberRoot = getWorkInProgressRoot() as FiberRoot;
    const ssrFormState = root.formState;
    if (ssrFormState !== null) {
      const isMatching = tryToClaimNextHydratableFormMarkerInstance((currentlyRenderingFiber as Fiber));
      if (isMatching) {
        initialState = (ssrFormState[0] as Awaited<S>);
      }
    }
  }
  const stateHook = mountWorkInProgressHook();
  stateHook.memoizedState = stateHook.baseState = initialState;
  const stateQueue = {
    pending: null,
    lanes: NoLanes,
    dispatch: null as unknown,
    lastRenderedReducer: actionStateReducer,
    lastRenderedState: initialState
  };
  stateHook.queue = stateQueue;
  const fiber = currentlyRenderingFiber;
  const setState: Dispatch<S | Awaited<S>> = (action: S | Awaited<S>): void => {
    dispatchSetState((fiber as Fiber), stateQueue as unknown as UpdateQueue<S | Awaited<S>, S | Awaited<S>>, action);
  };
  stateQueue.dispatch = setState;
  const pendingStateHook = mountStateImpl(false as Thenable<boolean> | boolean);
  const setPendingState: (arg0: boolean) => void = (action: boolean): void => {
    dispatchOptimisticSetState((fiber as Fiber), false, pendingStateHook.queue as unknown as UpdateQueue<S | Awaited<S>, S | Awaited<S>>, (action as S | Awaited<S>));
  };
  const actionQueueHook = mountWorkInProgressHook();
  const actionQueue: ActionStateQueue<S, P> = {
    state: initialState,
    dispatch: null as unknown as Dispatch<P>,
    action,
    pending: null
  };
  actionQueueHook.queue = actionQueue;
  const dispatch = (dispatchActionState as (
    fiber: Fiber,
    actionQueue: ActionStateQueue<S, P>,
    setPendingState: (arg0: boolean) => void,
    setState: Dispatch<S | Awaited<S>>,
    payload: P
  ) => void).bind(null, currentlyRenderingFiber as Fiber, actionQueue, setPendingState, setState) as Dispatch<P>;
  actionQueue.dispatch = dispatch;
  actionQueueHook.memoizedState = action;
  return [initialState, dispatch, false];
}
function updateActionState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
  const stateHook = updateWorkInProgressHook();
  const currentStateHook = currentHook as unknown as Hook;
  return updateActionStateImpl(stateHook, currentStateHook, action, initialState, permalink);
}
function updateActionStateImpl<S, P>(stateHook: Hook, currentStateHook: Hook, action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
  const [actionResult] = updateReducerImpl(stateHook, currentStateHook, actionStateReducer);
  const [isPending] = updateState(false);
  let state: Awaited<S>;
  if (typeof actionResult === "object" && actionResult !== null && typeof (actionResult as Record<string | symbol, unknown>).then === "function") {
    try {
      state = useThenable(actionResult as unknown as Thenable<Awaited<S>>);
    } catch (x) {
      if (x === SuspenseException) {
        throw SuspenseActionException;
      } else {
        throw x;
      }
    }
  } else {
    state = actionResult as Awaited<S>;
  }
  const actionQueueHook = updateWorkInProgressHook();
  const actionQueue = actionQueueHook.queue;
  const dispatch = (actionQueue as Record<string | symbol, unknown>).dispatch;
  const prevAction = actionQueueHook.memoizedState;
  if (action !== prevAction) {
    currentlyRenderingFiber!.flags = currentlyRenderingFiber!.flags | PassiveEffect;
    pushSimpleEffect(HookHasEffect | HookPassive, createEffectInstance(), () => actionStateActionEffect((actionQueue as ActionStateQueue<S, P>), action), null);
  }
  return (([state, dispatch, isPending] as unknown as (arg0: P) => void) as unknown as [Awaited<S>, (arg0: P) => void, boolean]);
}
function actionStateActionEffect<S, P>(actionQueue: ActionStateQueue<S, P>, action: (arg0: Awaited<S>, arg1: P) => S): void {
  actionQueue.action = action;
}
function rerenderActionState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
  const stateHook = updateWorkInProgressHook();
  const currentStateHook = currentHook;
  if (currentStateHook !== null) {
    return updateActionStateImpl(stateHook, currentStateHook, action, initialState, permalink);
  }
  updateWorkInProgressHook();
  const state: Awaited<S> = (stateHook.memoizedState as Awaited<S>);
  const actionQueueHook = updateWorkInProgressHook();
  const actionQueue = actionQueueHook.queue;
  const dispatch = (actionQueue as Record<string | symbol, unknown>).dispatch;
  actionQueueHook.memoizedState = action;
  return (([state, dispatch, false] as unknown as (arg0: P) => void) as unknown as [Awaited<S>, (arg0: P) => void, boolean]);
}
function pushSimpleEffect(tag: HookFlags, inst: EffectInstance, create: () => (() => void) | void, deps: Array<unknown> | void | null): Effect {
  const effect: Effect = {
    tag,
    create,
    deps,
    inst,
    next: null
  };
  return pushEffectImpl(effect);
}
function pushEffectImpl(effect: Effect): Effect {
  let componentUpdateQueue: null | FunctionComponentUpdateQueue = currentlyRenderingFiber!.functionComponentUpdateQueue;
  if (componentUpdateQueue === null) {
    componentUpdateQueue = createFunctionComponentUpdateQueue();
    currentlyRenderingFiber!.functionComponentUpdateQueue = componentUpdateQueue;
  }
  const lastEffect = componentUpdateQueue.lastEffect;
  if (lastEffect === null) {
    effect.next = effect;
    componentUpdateQueue.lastEffect = effect;
  } else {
    const firstEffect = lastEffect.next;
    lastEffect.next = effect;
    effect.next = firstEffect;
    componentUpdateQueue.lastEffect = effect;
  }
  componentUpdateQueue.effectCount += 1;
  return effect;
}
function createEffectInstance(): EffectInstance {
  return {
    destroy: undefined
  };
}
function mountRef<T>(initialValue: T): {
  current: T;
} {
  const hook = mountWorkInProgressHook();
  const ref = {
    current: initialValue
  };
  hook.memoizedState = ref;
  return ref;
}
function updateRef<T>(initialValue: T): {
  current: T;
} {
  const hook = updateWorkInProgressHook();
  return (hook.memoizedState as { current: T; });
}
function mountEffectImpl(fiberFlags: Flags, hookFlags: HookFlags, create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
  const hook = mountWorkInProgressHook();
  const nextDeps = deps === undefined ? null : deps;
  currentlyRenderingFiber!.flags = currentlyRenderingFiber!.flags | fiberFlags;
  hook.memoizedState = pushSimpleEffect(HookHasEffect | hookFlags, createEffectInstance(), create, nextDeps);
}
function updateEffectImpl(fiberFlags: Flags, hookFlags: HookFlags, create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
  const hook = updateWorkInProgressHook();
  const nextDeps = deps === undefined ? null : deps;
  const effect: Effect = (hook.memoizedState as Effect);
  const inst = effect.inst;
  if (currentHook !== null) {
    if (nextDeps !== null) {
      const prevEffect: Effect = (currentHook.memoizedState as Effect);
      const prevDeps = prevEffect.deps;
      if (areHookInputsEqual(nextDeps, (prevDeps as unknown[] | null))) {
        hook.memoizedState = pushSimpleEffect(hookFlags, inst, create, nextDeps);
        return;
      }
    }
  }
  currentlyRenderingFiber!.flags = currentlyRenderingFiber!.flags | fiberFlags;
  hook.memoizedState = pushSimpleEffect(HookHasEffect | hookFlags, inst, create, nextDeps);
}
function mountEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
  {
    mountEffectImpl(PassiveEffect | PassiveStaticEffect, HookPassive, create, deps);
  }
}
function updateEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
  updateEffectImpl(PassiveEffect, HookPassive, create, deps);
}
function useEffectEventImpl<Args, Return, F extends () => Return>(payload: EventFunctionPayload<Args, Return, F>) {
  currentlyRenderingFiber!.flags = currentlyRenderingFiber!.flags | UpdateEffect;
  let componentUpdateQueue: null | FunctionComponentUpdateQueue = currentlyRenderingFiber!.functionComponentUpdateQueue;
  if (componentUpdateQueue === null) {
    componentUpdateQueue = createFunctionComponentUpdateQueue();
    currentlyRenderingFiber!.functionComponentUpdateQueue = componentUpdateQueue;
    componentUpdateQueue.events = [payload];
  } else {
    const events = componentUpdateQueue.events;
    if (events === null) {
      componentUpdateQueue.events = [payload];
    } else {
      events.push(payload);
    }
  }
}
function mountEvent<Args, Return, F extends () => Return>(callback: F): F {
  const hook = mountWorkInProgressHook();
  const ref = {
    impl: callback
  };
  hook.memoizedState = ref;
  return (function eventFn(a: unknown, b: unknown, c: unknown, d: unknown): unknown {
    if (isInvalidExecutionContextForEventFunction()) {
      throw new Error("A function wrapped in useEffectEvent can't be called during rendering.");
    }
    return (ref.impl as (a: unknown, b: unknown, c: unknown, d: unknown) => unknown)(a, b, c, d);
  } as F);
}
function updateEvent<Args, Return, F extends () => Return>(callback: F): F {
  const hook = updateWorkInProgressHook();
  const ref = hook.memoizedState;
  useEffectEventImpl({
    ref: ref as { eventFn: F; impl: F },
    nextImpl: callback
  });
  return (function eventFn(a: unknown, b: unknown, c: unknown, d: unknown): unknown {
    if (isInvalidExecutionContextForEventFunction()) {
      throw new Error("A function wrapped in useEffectEvent can't be called during rendering.");
    }
    return (ref as { impl: (a: unknown, b: unknown, c: unknown, d: unknown) => unknown }).impl(a, b, c, d);
  } as F);
}
function mountInsertionEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
  mountEffectImpl(UpdateEffect, HookInsertion, create, deps);
}
function updateInsertionEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
  return updateEffectImpl(UpdateEffect, HookInsertion, create, deps);
}
function mountLayoutEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
  let fiberFlags: Flags = UpdateEffect | LayoutStaticEffect;
  
  return mountEffectImpl(fiberFlags, HookLayout, create, deps);
}
function updateLayoutEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
  return updateEffectImpl(UpdateEffect, HookLayout, create, deps);
}
function imperativeHandleEffect<T>(create: () => T, ref: {
  current: T | null;
} | ((inst: T | null) => unknown) | null | void): void | (() => void) {
  if (typeof ref === "function") {
    const refCallback = ref;
    const inst = create();
    const refCleanup = refCallback(inst);
    return () => {
      if (typeof refCleanup === "function") {
        refCleanup();
      } else {
        refCallback(null);
      }
    };
  } else if (ref !== null && ref !== undefined) {
    const refObject = ref;
    
    const inst = create();
    refObject.current = inst;
    return () => {
      refObject.current = null;
    };
  }
}
function mountImperativeHandle<T>(ref: {
  current: T | null;
} | ((inst: T | null) => unknown) | null | void, create: () => T, deps: Array<unknown> | void | null): void {
  
  const effectDeps = deps !== null && deps !== undefined ? deps.concat([ref]) : null;
  let fiberFlags: Flags = UpdateEffect | LayoutStaticEffect;
  
  mountEffectImpl(fiberFlags, HookLayout, () => imperativeHandleEffect(create, ref), effectDeps);
}
function updateImperativeHandle<T>(ref: {
  current: T | null;
} | ((inst: T | null) => unknown) | null | void, create: () => T, deps: Array<unknown> | void | null): void {
  
  const effectDeps = deps !== null && deps !== undefined ? deps.concat([ref]) : null;
  updateEffectImpl(UpdateEffect, HookLayout, () => imperativeHandleEffect(create, ref), effectDeps);
}
function mountDebugValue<T>(value: T, formatterFn: ((value: T) => unknown) | null | undefined): void {}
const updateDebugValue = mountDebugValue;
function mountCallback<T>(callback: T, deps: Array<unknown> | void | null): T {
  const hook = mountWorkInProgressHook();
  const nextDeps = deps === undefined ? null : deps;
  hook.memoizedState = [callback, nextDeps];
  return callback;
}
function updateCallback<T>(callback: T, deps: Array<unknown> | void | null): T {
  const hook = updateWorkInProgressHook();
  const nextDeps = deps === undefined ? null : deps;
  const prevState = hook.memoizedState;
  if (nextDeps !== null) {
    const prevDeps: Array<unknown> | null = ((prevState as DynamicValue)[1] as unknown as unknown[] | null);
    if (areHookInputsEqual(nextDeps, prevDeps)) {
      return ((prevState as DynamicValue)[0] as T);
    }
  }
  hook.memoizedState = [callback, nextDeps];
  return callback;
}
function mountMemo<T>(nextCreate: () => T, deps: Array<unknown> | void | null): T {
  const hook = mountWorkInProgressHook();
  const nextDeps = deps === undefined ? null : deps;
  const nextValue = nextCreate();
  if (shouldDoubleInvokeUserFnsInHooksDEV) {
    setIsStrictModeForDevtools(true);
    try {
      nextCreate();
    } finally {
      setIsStrictModeForDevtools(false);
    }
  }
  hook.memoizedState = [nextValue, nextDeps];
  return nextValue;
}
function updateMemo<T>(nextCreate: () => T, deps: Array<unknown> | void | null): T {
  const hook = updateWorkInProgressHook();
  const nextDeps = deps === undefined ? null : deps;
  const prevState = hook.memoizedState;
  if (nextDeps !== null) {
    const prevDeps: Array<unknown> | null = ((prevState as DynamicValue)[1] as unknown as unknown[] | null);
    if (areHookInputsEqual(nextDeps, prevDeps)) {
      return ((prevState as DynamicValue)[0] as T);
    }
  }
  const nextValue = nextCreate();
  if (shouldDoubleInvokeUserFnsInHooksDEV) {
    setIsStrictModeForDevtools(true);
    try {
      nextCreate();
    } finally {
      setIsStrictModeForDevtools(false);
    }
  }
  hook.memoizedState = [nextValue, nextDeps];
  return nextValue;
}
function mountDeferredValue<T>(value: T, initialValue?: T): T {
  const hook = mountWorkInProgressHook();
  return mountDeferredValueImpl(hook, value, initialValue);
}
function updateDeferredValue<T>(value: T, initialValue?: T): T {
  const hook = updateWorkInProgressHook();
  const resolvedCurrentHook: Hook = currentHook as Hook;
  const prevState: DeferredValueState<T> = (resolvedCurrentHook.memoizedState as DeferredValueState<T>);
  return updateDeferredValueImpl(hook, prevState.value, prevState.isInitial, value, initialValue);
}
function rerenderDeferredValue<T>(value: T, initialValue?: T): T {
  const hook = updateWorkInProgressHook();
  if (currentHook === null) {
    return mountDeferredValueImpl(hook, value, initialValue);
  } else {
    const prevState: DeferredValueState<T> = (currentHook.memoizedState as DeferredValueState<T>);
    return updateDeferredValueImpl(hook, prevState.value, prevState.isInitial, value, initialValue);
  }
}
function isRenderingDeferredWork(): boolean {
  if (!includesSomeLane(renderLanes, DeferredLane)) {
    return false;
  }
  const rootRenderLanes = getWorkInProgressRootRenderLanes();
  return !includesSomeLane(rootRenderLanes, UpdateLanes);
}
function mountDeferredValueImpl<T>(hook: Hook, value: T, initialValue?: T): T {
  if (initialValue !== undefined && !is(value, initialValue) && !isRenderingDeferredWork()) {
    const initialState: DeferredValueState<T> = {
      value: initialValue,
      isInitial: true
    };
    hook.memoizedState = initialState;
    const deferredLane = requestDeferredLane();
    currentlyRenderingFiber!.lanes = mergeLanes(currentlyRenderingFiber!.lanes, deferredLane);
    markSkippedUpdateLanes(deferredLane);
    return initialValue;
  } else {
    const nextState: DeferredValueState<T> = {
      value,
      isInitial: false
    };
    hook.memoizedState = nextState;
    return value;
  }
}
type DeferredValueState<T> = {
  value: T;
  isInitial: boolean;
};
function updateDeferredValueImpl<T>(hook: Hook, prevValue: T, prevIsInitial: boolean, value: T, initialValue?: T): T {
  if (prevIsInitial) {
    if (is(value, prevValue)) {
      const nextState: DeferredValueState<T> = {
        value,
        isInitial: false
      };
      hook.memoizedState = nextState;
      return value;
    }
    if (initialValue !== undefined) {
      const resultValue = mountDeferredValueImpl(hook, value, initialValue);
      if (!is(resultValue, prevValue)) {
        markWorkInProgressReceivedUpdate();
      }
      return resultValue;
    }
  }
  if (is(value, prevValue)) {
    return value;
  } else {
    if (isCurrentTreeHidden()) {
      const resultValue = mountDeferredValueImpl(hook, value, initialValue);
      if (!is(resultValue, prevValue)) {
        markWorkInProgressReceivedUpdate();
      }
      return resultValue;
    }
    const shouldDeferValue = !includesOnlyNonUrgentLanes(renderLanes) && !isRenderingDeferredWork();
    if (shouldDeferValue) {
      const deferredLane = requestDeferredLane();
      currentlyRenderingFiber!.lanes = mergeLanes(currentlyRenderingFiber!.lanes, deferredLane);
      markSkippedUpdateLanes(deferredLane);
      return prevValue;
    } else {
      markWorkInProgressReceivedUpdate();
      const nextState: DeferredValueState<T> = {
        value,
        isInitial: false
      };
      hook.memoizedState = nextState;
      return value;
    }
  }
}
function releaseAsyncTransition() {
  
}
function startTransition<S>(fiber: Fiber, queue: UpdateQueue<S | Thenable<S>, BasicStateAction<S | Thenable<S>>>, pendingState: S, finishedState: S, callback: () => unknown, options: StartTransitionOptions | undefined): void {
  const previousPriority = getCurrentUpdatePriority();
  setCurrentUpdatePriority(higherEventPriority(previousPriority, ContinuousEventPriority));
  const prevTransition = ReactSharedInternals.T;
  const currentTransition: Transition = {
    types: null,
    gesture: null,
    name: null,
    startTime: -1,
    _updatedFibers: new Set<Fiber>()
  };
  if (enableViewTransition) {
    currentTransition.types = prevTransition !== null ? prevTransition.types : null;
  }
  if (enableGestureTransition) {
    currentTransition.gesture = null;
  }
  if (enableTransitionTracing) {
    currentTransition.name = options !== undefined && options.name !== undefined ? options.name : null;
    currentTransition.startTime = now();
  }
  
  ReactSharedInternals.T = currentTransition;
  dispatchOptimisticSetState(fiber, false, queue, pendingState);
  try {
    const returnValue = callback();
    const onStartTransitionFinish = ReactSharedInternals.S;
    if (onStartTransitionFinish !== null) {
      onStartTransitionFinish(currentTransition, returnValue);
    }
    if (returnValue !== null && typeof returnValue === "object" && typeof (returnValue as Record<string | symbol, unknown>).then === "function") {
      const thenable = returnValue as unknown as Thenable<unknown>;
      
      const thenableForFinishedState = chainThenableValue(thenable, finishedState);
      dispatchSetStateInternal(fiber, (queue as UpdateQueue<S | Thenable<S>, unknown>), thenableForFinishedState as unknown, requestUpdateLane(fiber));
    } else {
      dispatchSetStateInternal(fiber, queue, finishedState, requestUpdateLane(fiber));
    }
  } catch (error) {
    const rejectedThenable: RejectedThenable<S> = {
      then() {},
      status: "rejected",
      reason: error
    };
    dispatchSetStateInternal(fiber, queue, rejectedThenable, requestUpdateLane(fiber));
  } finally {
    setCurrentUpdatePriority(previousPriority);
    if (prevTransition !== null && currentTransition.types !== null) {
      
      prevTransition.types = currentTransition.types;
    }
    ReactSharedInternals.T = prevTransition;
    
  }
}
const noop = () => {};
export function startHostTransition<F>(formFiber: Fiber, pendingState: TransitionStatus, action: ((arg0: F) => unknown) | null, formData: F): void {
  if (formFiber.tag !== HostComponent) {
    throw new Error("Expected the form instance to be a HostComponent. This " + "is a bug in React.");
  }
  const stateHook = ensureFormComponentIsStateful(formFiber);
  const queue: UpdateQueue<Thenable<TransitionStatus> | TransitionStatus, BasicStateAction<Thenable<TransitionStatus> | TransitionStatus>> = (stateHook.queue as UpdateQueue<number | Thenable<number>, BasicStateAction<number | Thenable<number>>>);
  startHostActionTimer(formFiber);
  startTransition(formFiber, (queue as UpdateQueue<number | Thenable<number | null> | null, BasicStateAction<number | Thenable<number | null> | null>>), pendingState, NoPendingHostTransition, action === null ? noop : () => {
    requestFormReset(formFiber);
    return action(formData);
  }, undefined);
}
function ensureFormComponentIsStateful(formFiber: Fiber) {
  const existingStateHook: Hook | null = (formFiber.memoizedState as Hook | null);
  if (existingStateHook !== null) {
    return existingStateHook;
  }
  const newQueue: UpdateQueue<Thenable<TransitionStatus> | TransitionStatus, BasicStateAction<Thenable<TransitionStatus> | TransitionStatus>> = (({
    pending: null,
    lanes: NoLanes,
    dispatch: null as unknown,
    lastRenderedReducer: basicStateReducer,
    lastRenderedState: NoPendingHostTransition
  } as unknown as ((arg0: BasicStateAction<number | Thenable<number>>) => unknown) | null) as unknown as UpdateQueue<number | Thenable<number>, BasicStateAction<number | Thenable<number>>>);
  const stateHook: Hook = {
    memoizedState: NoPendingHostTransition,
    baseState: NoPendingHostTransition,
    baseQueue: null,
    queue: newQueue,
    next: null
  };
  const initialResetState = {};
  const newResetStateQueue: UpdateQueue<Object, Object> = (({
    pending: null,
    lanes: NoLanes,
    dispatch: null as unknown,
    lastRenderedReducer: basicStateReducer,
    lastRenderedState: initialResetState
  } as unknown as ((arg0: Object) => unknown) | null) as unknown as UpdateQueue<Object, Object>);
  const resetStateHook: Hook = {
    memoizedState: initialResetState,
    baseState: initialResetState,
    baseQueue: null,
    queue: newResetStateQueue,
    next: null
  };
  stateHook.next = resetStateHook;
  formFiber.memoizedState = stateHook;
  const alternate = formFiber.alternate;
  if (alternate !== null) {
    alternate.memoizedState = stateHook;
  }
  return stateHook;
}
export function requestFormReset(formFiber: Fiber) {
  const transition = requestCurrentTransition();
  if (transition === null) {
    
  } else if (enableGestureTransition && transition.gesture) {
    throw new Error("Cannot requestFormReset() inside a startGestureTransition. " + "There should be no side-effects associated with starting a " + "Gesture until its Action is invoked. Move side-effects to the " + "Action instead.");
  }
  let stateHook: Hook = ensureFormComponentIsStateful(formFiber);
  const newResetState = {};
  if (stateHook.next === null) {
    stateHook = ((formFiber.alternate as { memoizedState: unknown }).memoizedState as Hook);
  }
  const resetStateHook: Hook = stateHook.next as Hook;
  const resetStateQueue = resetStateHook.queue;
  dispatchSetStateInternal(formFiber, (resetStateQueue as UpdateQueue<unknown, {}>), newResetState, requestUpdateLane(formFiber));
}
function mountTransition(): [boolean, (callback: () => void, options: StartTransitionOptions | undefined) => void] {
  const stateHook = mountStateImpl(false as Thenable<boolean> | boolean);
  const fiber = currentlyRenderingFiber;
  const start = (callback: () => void, options?: StartTransitionOptions): void => {
    startTransition((fiber as Fiber), (stateHook.queue as UpdateQueue<boolean | Thenable<boolean>, BasicStateAction<boolean | Thenable<boolean>>>), true, false, callback, options);
  };
  const hook = mountWorkInProgressHook();
  hook.memoizedState = start;
  return [false, start];
}
function updateTransition(): [boolean, (callback: () => void, options: StartTransitionOptions | undefined) => void] {
  const [booleanOrThenable] = updateState(false);
  const hook = updateWorkInProgressHook();
  const start = hook.memoizedState as (callback: () => void, options: StartTransitionOptions | undefined) => void;
  const isPending = typeof booleanOrThenable === "boolean" ? booleanOrThenable : useThenable<boolean>(booleanOrThenable as Thenable<boolean>);
  return [isPending, start];
}
function rerenderTransition(): [boolean, (callback: () => void, options: StartTransitionOptions | undefined) => void] {
  const [booleanOrThenable] = rerenderState(false);
  const hook = updateWorkInProgressHook();
  const start = hook.memoizedState as (callback: () => void, options: StartTransitionOptions | undefined) => void;
  const isPending = typeof booleanOrThenable === "boolean" ? booleanOrThenable : useThenable<boolean>(booleanOrThenable as Thenable<boolean>);
  return [isPending, start];
}
function useHostTransitionStatus(): TransitionStatus {
  return (readContext(HostTransitionContext) as number);
}
function mountId(): string {
  const hook = mountWorkInProgressHook();
  const root = getWorkInProgressRoot() as unknown as FiberRoot;
  const identifierPrefix = root.identifierPrefix;
  let id;
  if (getIsHydrating()) {
    const treeId = getTreeId();
    id = "_" + identifierPrefix + "R_" + treeId;
    const localId = localIdCounter++;
    if (localId > 0) {
      id += "H" + localId.toString(32);
    }
    id += "_";
  } else {
    const globalClientId = globalClientIdCounter++;
    id = "_" + identifierPrefix + "r_" + globalClientId.toString(32) + "_";
  }
  hook.memoizedState = id;
  return id;
}
function updateId(): string {
  const hook = updateWorkInProgressHook();
  const id: string = (hook.memoizedState as string);
  return id;
}
function dispatchReducerAction<S, A>(fiber: Fiber, queue: UpdateQueue<S, A>, action: A, ...args: Array<unknown>): void {
  
  const lane = requestUpdateLane(fiber);
  const update: Update<S, A> = ({
    lane,
    revertLane: NoLane,
    gesture: null,
    action,
    hasEagerState: false,
    eagerState: null,
    next: null as unknown
  } as Update<S, A>);
  if (isRenderPhaseUpdate(fiber)) {
    enqueueRenderPhaseUpdate(queue, update);
  } else {
    const root = enqueueConcurrentHookUpdate(fiber, queue, update, lane);
    if (root !== null) {
      startUpdateTimerByLane(lane, "dispatch()", fiber);
      scheduleUpdateOnFiber(root, fiber, lane);
      entangleTransitionUpdate(root, queue, lane);
    }
  }
  markUpdateInDevTools(fiber, lane, action);
}
function dispatchSetState<S, A>(fiber: Fiber, queue: UpdateQueue<S, A>, action: A, ...args: Array<unknown>): void {
  
  const lane = requestUpdateLane(fiber);
  const didScheduleUpdate = dispatchSetStateInternal(fiber, queue, action, lane);
  if (didScheduleUpdate) {
    startUpdateTimerByLane(lane, "setState()", fiber);
  }
  markUpdateInDevTools(fiber, lane, action);
}
function dispatchSetStateInternal<S, A>(fiber: Fiber, queue: UpdateQueue<S, A>, action: A, lane: Lane): boolean {
  const update: Update<S, A> = ({
    lane,
    revertLane: NoLane,
    gesture: null,
    action,
    hasEagerState: false,
    eagerState: null,
    next: null as unknown
  } as Update<S, A>);
  if (isRenderPhaseUpdate(fiber)) {
    enqueueRenderPhaseUpdate(queue, update);
  } else {
    const alternate = fiber.alternate;
    if (fiber.lanes === NoLanes && (alternate === null || alternate.lanes === NoLanes)) {
      const lastRenderedReducer = queue.lastRenderedReducer;
      if (lastRenderedReducer !== null) {
        let prevDispatcher: unknown = null;
        
        try {
          const currentState: S = queue.lastRenderedState as S;
          const eagerState = lastRenderedReducer(currentState, action);
          update.hasEagerState = true;
          update.eagerState = eagerState;
          if (is(eagerState, currentState)) {
            enqueueConcurrentHookUpdateAndEagerlyBailout(fiber, queue, update);
            return false;
          }
        } catch (error) {} finally {
          
        }
      }
    }
    const root = enqueueConcurrentHookUpdate(fiber, queue, update, lane);
    if (root !== null) {
      scheduleUpdateOnFiber(root, fiber, lane);
      entangleTransitionUpdate(root, queue, lane);
      return true;
    }
  }
  return false;
}
function dispatchOptimisticSetState<S, A>(fiber: Fiber, throwIfDuringRender: boolean, queue: UpdateQueue<S, A>, action: A): void {
  const transition = requestCurrentTransition();
  
  const lane = enableGestureTransition && transition !== null && transition.gesture ? GestureLane : SyncLane;
  const update: Update<S, A> = ({
    lane: lane,
    revertLane: requestTransitionLane(transition),
    gesture: null,
    action,
    hasEagerState: false,
    eagerState: null,
    next: null as unknown
  } as Update<S, A>);
  if (isRenderPhaseUpdate(fiber)) {
    if (throwIfDuringRender) {
      throw new Error("Cannot update optimistic state while rendering.");
    } else {
      
    }
  } else {
    const root = enqueueConcurrentHookUpdate(fiber, queue, update, lane);
    if (root !== null) {
      startUpdateTimerByLane(lane, "setOptimistic()", fiber);
      scheduleUpdateOnFiber(root, fiber, lane);
      if (lane === SyncLane) {
        const revertLane = update.revertLane;
        enqueueConcurrentRenderForLane(fiber, revertLane);
        scheduleUpdateOnFiber(root, fiber, revertLane);
      }
      if (enableGestureTransition && transition !== null) {
        const provider = transition.gesture;
        if (provider !== null) {
          const gesture = update.gesture = scheduleGesture(root, (provider as unknown as null));
          if (gesture.revertLane === NoLane) {
            gesture.revertLane = update.revertLane;
          } else {
            update.revertLane = gesture.revertLane;
          }
        }
      }
    }
  }
  markUpdateInDevTools(fiber, lane, action);
}
function isRenderPhaseUpdate(fiber: Fiber): boolean {
  const alternate = fiber.alternate;
  return fiber === currentlyRenderingFiber || alternate !== null && alternate === currentlyRenderingFiber;
}
function enqueueRenderPhaseUpdate<S, A>(queue: UpdateQueue<S, A>, update: Update<S, A>): void {
  didScheduleRenderPhaseUpdateDuringThisPass = didScheduleRenderPhaseUpdate = true;
  const pending = queue.pending;
  if (pending === null) {
    update.next = update;
  } else {
    update.next = pending.next;
    pending.next = update;
  }
  queue.pending = update;
}
function entangleTransitionUpdate<S, A>(root: FiberRoot, queue: UpdateQueue<S, A>, lane: Lane): void {
  if (isTransitionLane(lane)) {
    let queueLanes = queue.lanes;
    queueLanes = intersectLanes(queueLanes, root.pendingLanes);
    const newQueueLanes = mergeLanes(queueLanes, lane);
    queue.lanes = newQueueLanes;
    markRootEntangled(root, newQueueLanes);
  }
}
function markUpdateInDevTools<A>(fiber: Fiber, lane: Lane, action: A): void {
  if (enableSchedulingProfiler) {
    markStateUpdateScheduled(fiber, lane);
  }
}
export const ContextOnlyDispatcher: Dispatcher = (({
  readContext,
  use,
  useCallback: throwInvalidHookError,
  useContext: throwInvalidHookError,
  useEffect: throwInvalidHookError,
  useImperativeHandle: throwInvalidHookError,
  useLayoutEffect: throwInvalidHookError,
  useInsertionEffect: throwInvalidHookError,
  useMemo: throwInvalidHookError,
  useReducer: throwInvalidHookError,
  useRef: throwInvalidHookError,
  useState: throwInvalidHookError,
  useDebugValue: throwInvalidHookError,
  useDeferredValue: throwInvalidHookError,
  useTransition: throwInvalidHookError,
  useSyncExternalStore: throwInvalidHookError,
  useId: throwInvalidHookError,
  useHostTransitionStatus: throwInvalidHookError,
  useFormState: throwInvalidHookError,
  useActionState: throwInvalidHookError,
  useOptimistic: throwInvalidHookError,
  useMemoCache: throwInvalidHookError,
  useEffectEvent: throwInvalidHookError
} as unknown as <T>(callback: T, deps: void | unknown[] | null) => T) as unknown as Dispatcher);
const HooksDispatcherOnMount: Dispatcher = {
  readContext,
  use,
  useCallback: mountCallback,
  useContext: readContext,
  useEffect: mountEffect,
  useImperativeHandle: mountImperativeHandle,
  useLayoutEffect: mountLayoutEffect,
  useInsertionEffect: mountInsertionEffect,
  useMemo: mountMemo,
  useReducer: mountReducer,
  useRef: mountRef,
  useState: mountState,
  useDebugValue: mountDebugValue,
  useDeferredValue: mountDeferredValue,
  useTransition: mountTransition,
  useSyncExternalStore: mountSyncExternalStore,
  useId: mountId,
  useHostTransitionStatus: useHostTransitionStatus,
  useFormState: mountActionState,
  useActionState: mountActionState,
  useOptimistic: mountOptimistic,
  useMemoCache,
  useEffectEvent: mountEvent
};
const HooksDispatcherOnUpdate: Dispatcher = {
  readContext,
  use,
  useCallback: updateCallback,
  useContext: readContext,
  useEffect: updateEffect,
  useImperativeHandle: updateImperativeHandle,
  useInsertionEffect: updateInsertionEffect,
  useLayoutEffect: updateLayoutEffect,
  useMemo: updateMemo,
  useReducer: updateReducer,
  useRef: updateRef,
  useState: updateState,
  useDebugValue: updateDebugValue,
  useDeferredValue: updateDeferredValue,
  useTransition: updateTransition,
  useSyncExternalStore: updateSyncExternalStore,
  useId: updateId,
  useHostTransitionStatus: useHostTransitionStatus,
  useFormState: updateActionState,
  useActionState: updateActionState,
  useOptimistic: updateOptimistic,
  useMemoCache,
  useEffectEvent: updateEvent
};
const HooksDispatcherOnRerender: Dispatcher = {
  readContext,
  use,
  useCallback: updateCallback,
  useContext: readContext,
  useEffect: updateEffect,
  useImperativeHandle: updateImperativeHandle,
  useInsertionEffect: updateInsertionEffect,
  useLayoutEffect: updateLayoutEffect,
  useMemo: updateMemo,
  useReducer: rerenderReducer,
  useRef: updateRef,
  useState: rerenderState,
  useDebugValue: updateDebugValue,
  useDeferredValue: rerenderDeferredValue,
  useTransition: rerenderTransition,
  useSyncExternalStore: updateSyncExternalStore,
  useId: updateId,
  useHostTransitionStatus: useHostTransitionStatus,
  useFormState: rerenderActionState,
  useActionState: rerenderActionState,
  useOptimistic: rerenderOptimistic,
  useMemoCache,
  useEffectEvent: updateEvent
};
let HooksDispatcherOnMountInDEV: Dispatcher | null = null;
let HooksDispatcherOnMountWithHookTypesInDEV: Dispatcher | null = null;
let HooksDispatcherOnUpdateInDEV: Dispatcher | null = null;
let HooksDispatcherOnRerenderInDEV: Dispatcher | null = null;
let InvalidNestedHooksDispatcherOnMountInDEV: Dispatcher | null = null;
let InvalidNestedHooksDispatcherOnUpdateInDEV: Dispatcher | null = null;
let InvalidNestedHooksDispatcherOnRerenderInDEV: Dispatcher | null = null;
