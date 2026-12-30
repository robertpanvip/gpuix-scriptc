// @ts-nocheck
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
if (__DEV__) {
  didWarnAboutMismatchedHooksForComponent = new Set();
  didWarnAboutUseWrappedInTryCatch = new Set();
  didWarnAboutAsyncClientComponent = new Set();
  didWarnAboutUseFormState = new Set();
}
export type Hook = {
  memoizedState: any;
  baseState: any;
  baseQueue: Update<any, any> | null;
  queue: any;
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
  next: Effect;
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
  events: Array<EventFunctionPayload<any, any, any>> | null;
  stores: Array<StoreConsistencyCheck<any>> | null;
  memoCache: MemoCache | null;
};
type BasicStateAction<S> = ((arg0: S) => S) | S;
type Dispatch<A> = (arg0: A) => void;
let renderLanes: Lanes = NoLanes;
let currentlyRenderingFiber: Fiber = null as any;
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
  if (__DEV__) {
    const hookName = currentHookNameInDev as any as HookType;
    if (hookTypesDev === null) {
      hookTypesDev = [hookName];
    } else {
      hookTypesDev.push(hookName);
    }
  }
}
function updateHookTypesDev(): void {
  if (__DEV__) {
    const hookName = currentHookNameInDev as any as HookType;
    if (hookTypesDev !== null) {
      devHookState.hookTypesUpdateIndexDev = devHookState.hookTypesUpdateIndexDev + 1;
      if (hookTypesDev[devHookState.hookTypesUpdateIndexDev] !== hookName) {
        warnOnHookMismatchInDev(hookName);
      }
    }
  }
}
function checkDepsAreArrayDev(deps: unknown): void {
  if (__DEV__) {
    if (deps !== undefined && deps !== null && !isArray(deps)) {
      console.error("%s received a final argument that is not an array (instead, received `%s`). When " + "specified, the final argument must be an array.", currentHookNameInDev, typeof deps);
    }
  }
}
function warnOnHookMismatchInDev(currentHookName: HookType): void {
  if (__DEV__) {
    const componentName = getComponentNameFromFiber(currentlyRenderingFiber);
    if (!didWarnAboutMismatchedHooksForComponent.has(componentName)) {
      didWarnAboutMismatchedHooksForComponent.add(componentName);
      if (hookTypesDev !== null) {
        let table = "";
        const secondColumnStart = 30;
        for (let i = 0; i <= (devHookState.hookTypesUpdateIndexDev as any as number); i++) {
          const oldHookName = hookTypesDev[i];
          const newHookName = i === devHookState.hookTypesUpdateIndexDev as any as number ? currentHookName : oldHookName;
          let row = `${i + 1}. ${oldHookName}`;
          while (row.length < secondColumnStart) {
            row += " ";
          }
          row += newHookName + "\n";
          table += row;
        }
        console.error("React has detected a change in the order of Hooks called by %s. " + "This will lead to bugs and errors if not fixed. " + "For more information, read the Rules of Hooks: https://react.dev/link/rules-of-hooks\n\n" + "   Previous render            Next render\n" + "   ------------------------------------------------------\n" + "%s" + "   ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^\n", componentName, table);
      }
    }
  }
}
function warnOnUseFormStateInDev(): void {
  if (__DEV__) {
    const componentName = getComponentNameFromFiber(currentlyRenderingFiber);
    if (!didWarnAboutUseFormState.has(componentName)) {
      didWarnAboutUseFormState.add(componentName);
      console.error("ReactDOM.useFormState has been renamed to React.useActionState. " + "Please update %s to use React.useActionState.", componentName);
    }
  }
}
function warnIfAsyncClientComponent(Component: Function) {
  if (__DEV__) {
    const isAsyncFunction = Object.prototype.toString.call(Component) === "[object AsyncFunction]" || Object.prototype.toString.call(Component) === "[object AsyncGeneratorFunction]";
    if (isAsyncFunction) {
      const componentName = getComponentNameFromFiber(currentlyRenderingFiber);
      if (!didWarnAboutAsyncClientComponent.has(componentName)) {
        didWarnAboutAsyncClientComponent.add(componentName);
        console.error("%s is an async Client Component. " + "Only Server Components can be async at the moment. This error is often caused by accidentally " + "adding `'use client'` to a module that was originally written " + "for the server.", componentName === null ? "An unknown Component" : `<${componentName}>`);
      }
    }
  }
}
function throwInvalidHookError() {
  throw new Error("Invalid hook call. Hooks can only be called inside of the body of a function component. This could happen for" + " one of the following reasons:\n" + "1. You might have mismatching versions of React and the renderer (such as React DOM)\n" + "2. You might be breaking the Rules of Hooks\n" + "3. You might have more than one copy of React in the same app\n" + "See https://react.dev/link/invalid-hook-call for tips about how to debug and fix this problem.");
}
function areHookInputsEqual(nextDeps: Array<unknown>, prevDeps: Array<unknown> | null): boolean {
  if (__DEV__) {
    if (ignorePreviousDependencies) {
      return false;
    }
  }
  if (prevDeps === null) {
    if (__DEV__) {
      console.error("%s received a final argument during this render, but not during " + "the previous render. Even though the final argument is optional, " + "its type cannot change between renders.", currentHookNameInDev);
    }
    return false;
  }
  if (__DEV__) {
    if (nextDeps.length !== prevDeps.length) {
      console.error("The final argument passed to %s changed size between renders. The " + "order and size of this array must remain constant.\n\n" + "Previous: %s\n" + "Incoming: %s", currentHookNameInDev, `[${prevDeps.join(", ")}]`, `[${nextDeps.join(", ")}]`);
    }
  }
  for (let i = 0; i < prevDeps.length && i < nextDeps.length; i++) {
    if (is(nextDeps[i], prevDeps[i])) {
      continue;
    }
    return false;
  }
  return true;
}
export function renderWithHooks<Props, SecondArg>(current: Fiber | null, workInProgress: Fiber, Component: (p: Props, arg: SecondArg) => any, props: Props, secondArg: SecondArg, nextRenderLanes: Lanes): any {
  renderLanes = nextRenderLanes;
  currentlyRenderingFiber = workInProgress;
  didSkipUpdateOrChangeState = false;
  if (__DEV__) {
    hookTypesDev = current !== null ? current._debugHookTypes as any as Array<HookType> : null;
    devHookState.hookTypesUpdateIndexDev = -1;
    ignorePreviousDependencies = current !== null && current.type !== workInProgress.type;
    warnIfAsyncClientComponent(Component);
  }
  workInProgress.memoizedState = null;
  workInProgress.updateQueue = null;
  workInProgress.lanes = NoLanes;
  if (__DEV__) {
    if (current !== null && current.memoizedState !== null) {
      ReactSharedInternals.H = HooksDispatcherOnUpdateInDEV;
    } else if (hookTypesDev !== null) {
      ReactSharedInternals.H = HooksDispatcherOnMountWithHookTypesInDEV;
    } else {
      ReactSharedInternals.H = HooksDispatcherOnMountInDEV;
    }
  } else {
    ReactSharedInternals.H = current === null || current.memoizedState === null ? HooksDispatcherOnMount : HooksDispatcherOnUpdate;
  }
  const shouldDoubleRenderDEV = __DEV__ && (workInProgress.mode & StrictLegacyMode) !== NoMode;
  shouldDoubleInvokeUserFnsInHooksDEV = shouldDoubleRenderDEV;
  let children = __DEV__ ? callComponentInDEV(Component, props, secondArg) : Component(props, secondArg);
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
function finishRenderingHooks<Props, SecondArg>(current: Fiber | null, workInProgress: Fiber, Component: (p: Props, arg: SecondArg) => any): void {
  if (__DEV__) {
    workInProgress._debugHookTypes = hookTypesDev;
    if (workInProgress.dependencies === null) {
      if (thenableState !== null) {
        workInProgress.dependencies = {
          lanes: NoLanes,
          firstContext: null,
          _debugThenableState: thenableState
        };
      }
    } else {
      workInProgress.dependencies._debugThenableState = thenableState;
    }
    checkIfUseWasUsedBefore(workInProgress, thenableState);
  }
  ReactSharedInternals.H = ContextOnlyDispatcher;
  const didRenderTooFewHooks = currentHook !== null && currentHook.next !== null;
  renderLanes = NoLanes;
  currentlyRenderingFiber = null as any;
  currentHook = null;
  workInProgressHook = null;
  if (__DEV__) {
    currentHookNameInDev = null;
    hookTypesDev = null;
    devHookState.hookTypesUpdateIndexDev = -1;
    if (current !== null && (current.flags & StaticMaskEffect) !== (workInProgress.flags & StaticMaskEffect)) {
      console.error("Internal React error: Expected static flag was missing. Please " + "notify the React team.");
    }
  }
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
  if (__DEV__) {
    if (checkIfUseWrappedInTryCatch()) {
      const componentName = getComponentNameFromFiber(workInProgress) || "Unknown";
      if (!didWarnAboutUseWrappedInTryCatch.has(componentName) && !didWarnAboutAsyncClientComponent.has(componentName)) {
        didWarnAboutUseWrappedInTryCatch.add(componentName);
        console.error("`use` was called from inside a try/catch block. This is not allowed " + "and can lead to unexpected behavior. To handle errors triggered " + "by `use`, wrap your component in a error boundary.");
      }
    }
  }
}
export function replaySuspendedComponentWithHooks<Props, SecondArg>(current: Fiber | null, workInProgress: Fiber, Component: (p: Props, arg: SecondArg) => any, props: Props, secondArg: SecondArg): any {
  if (__DEV__) {
    devHookState.hookTypesUpdateIndexDev = -1;
    ignorePreviousDependencies = current !== null && current.type !== workInProgress.type;
  }
  workInProgress.updateQueue = null;
  const children = renderWithHooksAgain(workInProgress, Component, props, secondArg);
  finishRenderingHooks(current, workInProgress, Component);
  return children;
}
function renderWithHooksAgain<Props, SecondArg>(workInProgress: Fiber, Component: (p: Props, arg: SecondArg) => any, props: Props, secondArg: SecondArg): any {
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
    if (__DEV__) {
      ignorePreviousDependencies = false;
    }
    currentHook = null;
    workInProgressHook = null;
    if (workInProgress.updateQueue != null) {
      resetFunctionComponentUpdateQueue(workInProgress.updateQueue as any);
    }
    if (__DEV__) {
      devHookState.hookTypesUpdateIndexDev = -1;
    }
    ReactSharedInternals.H = __DEV__ ? HooksDispatcherOnRerenderInDEV : HooksDispatcherOnRerender;
    children = __DEV__ ? callComponentInDEV(Component, props, secondArg) : Component(props, secondArg);
  } while (didScheduleRenderPhaseUpdateDuringThisPass);
  return children;
}
export function renderTransitionAwareHostComponentWithHooks(current: Fiber | null, workInProgress: Fiber, lanes: Lanes): TransitionStatus {
  return renderWithHooks(current, workInProgress, TransitionAwareHostComponent, null, null, lanes);
}
export function TransitionAwareHostComponent(): TransitionStatus {
  const dispatcher: any = ReactSharedInternals.H;
  const [maybeThenable] = dispatcher.useState();
  let nextState;
  if (typeof maybeThenable.then === "function") {
    const thenable: Thenable<TransitionStatus> = maybeThenable as any;
    nextState = useThenable(thenable);
  } else {
    const status: TransitionStatus = maybeThenable;
    nextState = status;
  }
  const [nextResetState] = dispatcher.useState();
  const prevResetState = currentHook !== null ? currentHook.memoizedState : null;
  if (prevResetState !== nextResetState) {
    currentlyRenderingFiber.flags |= FormReset;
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
  if (__DEV__ && (workInProgress.mode & StrictEffectsMode) !== NoMode) {
    workInProgress.flags &= ~(MountPassiveDevEffect | MountLayoutDevEffect | PassiveEffect | UpdateEffect);
  } else {
    workInProgress.flags &= ~(PassiveEffect | UpdateEffect);
  }
  if (!didSkipUpdateOrChangeState) {
    current.lanes = removeLanes(current.lanes, removeLanes(lanes, getLanesUpdatedDuringRender()));
  }
}
export function resetHooksAfterThrow(): void {
  currentlyRenderingFiber = null as any;
  ReactSharedInternals.H = ContextOnlyDispatcher;
}
export function resetHooksOnUnwind(workInProgress: Fiber): void {
  if (didScheduleRenderPhaseUpdate) {
    let hook: Hook | null = workInProgress.memoizedState;
    while (hook !== null) {
      const queue = hook.queue;
      if (queue !== null) {
        queue.pending = null;
      }
      hook = hook.next;
    }
    didScheduleRenderPhaseUpdate = false;
  }
  renderLanes = NoLanes;
  currentlyRenderingFiber = null as any;
  currentHook = null;
  workInProgressHook = null;
  if (__DEV__) {
    hookTypesDev = null;
    devHookState.hookTypesUpdateIndexDev = -1;
    currentHookNameInDev = null;
  }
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
    currentlyRenderingFiber.memoizedState = workInProgressHook = hook;
  } else {
    workInProgressHook = workInProgressHook.next = hook;
  }
  return workInProgressHook;
}
function updateWorkInProgressHook(): Hook {
  let nextCurrentHook: null | Hook;
  if (currentHook === null) {
    const current = currentlyRenderingFiber.alternate;
    if (current !== null) {
      nextCurrentHook = current.memoizedState;
    } else {
      nextCurrentHook = null;
    }
  } else {
    nextCurrentHook = currentHook.next;
  }
  let nextWorkInProgressHook: null | Hook;
  if (workInProgressHook === null) {
    nextWorkInProgressHook = currentlyRenderingFiber.memoizedState;
  } else {
    nextWorkInProgressHook = workInProgressHook.next;
  }
  if (nextWorkInProgressHook !== null) {
    workInProgressHook = nextWorkInProgressHook;
    nextWorkInProgressHook = workInProgressHook.next;
    currentHook = nextCurrentHook;
  } else {
    if (nextCurrentHook === null) {
      const currentFiber = currentlyRenderingFiber.alternate;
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
      currentlyRenderingFiber.memoizedState = workInProgressHook = newHook;
    } else {
      workInProgressHook = workInProgressHook.next = newHook;
    }
  }
  return workInProgressHook;
}
function createFunctionComponentUpdateQueue(): FunctionComponentUpdateQueue {
  return {
    lastEffect: null,
    events: null,
    stores: null,
    memoCache: null
  };
}
function resetFunctionComponentUpdateQueue(updateQueue: FunctionComponentUpdateQueue): void {
  updateQueue.lastEffect = null;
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
  const result = trackUsedThenable(thenableState, thenable, index, __DEV__ ? currentlyRenderingFiber : null);
  const workInProgressFiber = currentlyRenderingFiber;
  const nextWorkInProgressHook = workInProgressHook === null ? workInProgressFiber.memoizedState : workInProgressHook.next;
  if (nextWorkInProgressHook !== null) {} else {
    const currentFiber = workInProgressFiber.alternate;
    if (__DEV__) {
      if (currentFiber !== null && currentFiber.memoizedState !== null) {
        ReactSharedInternals.H = HooksDispatcherOnUpdateInDEV;
      } else {
        ReactSharedInternals.H = HooksDispatcherOnMountInDEV;
      }
    } else {
      ReactSharedInternals.H = currentFiber === null || currentFiber.memoizedState === null ? HooksDispatcherOnMount : HooksDispatcherOnUpdate;
    }
  }
  return result;
}
function use<T>(usable: Usable<T>): T {
  if (usable !== null && typeof usable === "object") {
    if (typeof usable.then === "function") {
      const thenable: Thenable<T> = usable as any;
      return useThenable(thenable);
    } else if (usable.$$typeof === REACT_RECOVERABLE_TYPE) {
      return undefined as any;
    } else if (usable.$$typeof === REACT_CONTEXT_TYPE) {
      const context: ReactContext<T> = usable as any;
      return readContext(context);
    }
  }
  throw new Error("An unsupported type was passed to use(): " + String(usable));
}
function useMemoCache(size: number): Array<any> {
  let memoCache: any = null;
  let updateQueue: FunctionComponentUpdateQueue | null = currentlyRenderingFiber.updateQueue as any;
  if (updateQueue !== null) {
    memoCache = updateQueue.memoCache;
  }
  if (memoCache == null) {
    const current: Fiber | null = currentlyRenderingFiber.alternate;
    if (current !== null) {
      const currentUpdateQueue: FunctionComponentUpdateQueue | null = current.updateQueue as any;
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
    currentlyRenderingFiber.updateQueue = updateQueue;
  }
  updateQueue.memoCache = memoCache;
  let data: Array<unknown> = memoCache.data[memoCache.index];
  if (data === undefined || __DEV__ && ignorePreviousDependencies) {
    const fresh: Array<unknown> = [];
    for (let i = 0; i < size; i++) {
      fresh.push(REACT_MEMO_CACHE_SENTINEL);
    }
    memoCache.data[memoCache.index] = fresh;
    data = fresh;
  } else if (data.length !== size) {
    if (__DEV__) {
      console.error("Expected a constant size argument for each invocation of useMemoCache. " + "The previous cache was allocated with size %s but size %s was requested.", data.length, size);
    }
  }
  memoCache.index = memoCache.index + 1;
  return data;
}
function basicStateReducer(state: any, action: any): any {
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
    initialState = initialArg as any as S;
  }
  hook.memoizedState = hook.baseState = initialState;
  const queue: UpdateQueue<S, A> = {
    pending: null,
    lanes: NoLanes,
    dispatch: null,
    lastRenderedReducer: reducer,
    lastRenderedState: initialState as any
  };
  hook.queue = queue;
  const dispatch: Dispatch<A> = queue.dispatch = () => dispatchReducerAction(currentlyRenderingFiber, queue) as any;
  return [hook.memoizedState, dispatch];
}
function updateReducer<S, I, A>(reducer: (arg0: S, arg1: A) => S, initialArg: I, init?: (arg0: I) => S): [S, Dispatch<A>] {
  const hook = updateWorkInProgressHook();
  return updateReducerImpl(hook, currentHook as any as Hook, reducer);
}
function updateReducerImpl<S, A>(hook: Hook, current: Hook, reducer: (arg0: S, arg1: A) => S): [S, Dispatch<A>] {
  const queue = hook.queue;
  if (queue === null) {
    throw new Error("Should have a queue. You are likely calling Hooks conditionally, " + "which is not allowed. (https://react.dev/link/invalid-hook-call)");
  }
  queue.lastRenderedReducer = reducer;
  let baseQueue = hook.baseQueue;
  const pendingQueue = queue.pending;
  if (pendingQueue !== null) {
    if (baseQueue !== null) {
      const baseFirst = baseQueue.next;
      const pendingFirst = pendingQueue.next;
      baseQueue.next = pendingFirst;
      pendingQueue.next = baseFirst;
    }
    if (__DEV__) {
      if (current.baseQueue !== baseQueue) {
        console.error("Internal error: Expected work-in-progress queue to be a clone. " + "This is a bug in React.");
      }
    }
    current.baseQueue = baseQueue = pendingQueue;
    queue.pending = null;
  }
  const baseState = hook.baseState;
  if (baseQueue === null) {
    hook.memoizedState = baseState;
  } else {
    const first = baseQueue.next;
    let newState = baseState;
    let newBaseState: any = null;
    let newBaseQueueFirst: any = null;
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
        const clone: Update<S, A> = {
          lane: updateLane,
          revertLane: update.revertLane,
          gesture: update.gesture,
          action: update.action,
          hasEagerState: update.hasEagerState,
          eagerState: update.eagerState,
          next: null as any
        };
        if (newBaseQueueLast === null) {
          newBaseQueueFirst = newBaseQueueLast = clone;
          newBaseState = newState;
        } else {
          newBaseQueueLast = newBaseQueueLast.next = clone;
        }
        currentlyRenderingFiber.lanes = mergeLanes(currentlyRenderingFiber.lanes, updateLane);
        markSkippedUpdateLanes(updateLane);
      } else {
        const revertLane = update.revertLane;
        if (revertLane === NoLane) {
          if (newBaseQueueLast !== null) {
            const clone: Update<S, A> = {
              lane: NoLane,
              revertLane: NoLane,
              gesture: null,
              action: update.action,
              hasEagerState: update.hasEagerState,
              eagerState: update.eagerState,
              next: null as any
            };
            newBaseQueueLast = newBaseQueueLast.next = clone;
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
            const clone: Update<S, A> = {
              lane: NoLane,
              revertLane: update.revertLane,
              gesture: null,
              action: update.action,
              hasEagerState: update.hasEagerState,
              eagerState: update.eagerState,
              next: null as any
            };
            if (newBaseQueueLast === null) {
              newBaseQueueFirst = newBaseQueueLast = clone;
              newBaseState = newState;
            } else {
              newBaseQueueLast = newBaseQueueLast.next = clone;
            }
            currentlyRenderingFiber.lanes = mergeLanes(currentlyRenderingFiber.lanes, revertLane);
            markSkippedUpdateLanes(revertLane);
          }
        }
        const action = update.action;
        if (shouldDoubleInvokeUserFnsInHooksDEV) {
          reducer(newState, action);
        }
        const prevState = newState;
        if (update.hasEagerState) {
          newState = update.eagerState as any as S;
        } else {
          newState = reducer(newState, action);
        }
        if (revertLane === NoLane && reducer as any === basicStateReducer && is(prevState, newState)) {
          noOpUpdateCount++;
        }
      }
      update = update.next;
    } while (update !== null && update !== first);
    if (newBaseQueueLast === null) {
      newBaseState = newState;
    } else {
      newBaseQueueLast.next = newBaseQueueFirst as any;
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
    queue.lastRenderedState = newState;
  }
  if (baseQueue === null) {
    queue.lanes = intersectLanes(queue.lanes, getLanesUpdatedDuringRender());
  }
  const dispatch: Dispatch<A> = queue.dispatch as any;
  return [hook.memoizedState, dispatch];
}
function rerenderReducer<S, I, A>(reducer: (arg0: S, arg1: A) => S, initialArg: I, init?: (arg0: I) => S): [S, Dispatch<A>] {
  const hook = updateWorkInProgressHook();
  const queue = hook.queue;
  if (queue === null) {
    throw new Error("Should have a queue. You are likely calling Hooks conditionally, " + "which is not allowed. (https://react.dev/link/invalid-hook-call)");
  }
  queue.lastRenderedReducer = reducer;
  const dispatch: Dispatch<A> = queue.dispatch as any;
  const lastRenderPhaseUpdate = queue.pending;
  let newState = hook.memoizedState;
  if (lastRenderPhaseUpdate !== null) {
    queue.pending = null;
    const firstRenderPhaseUpdate = lastRenderPhaseUpdate.next;
    let update = firstRenderPhaseUpdate;
    do {
      const action = update.action;
      newState = reducer(newState, action);
      const baseQueueLast = hook.baseQueue;
      if (baseQueueLast !== null) {
        const clone: Update<S, A> = {
          lane: NoLane,
          revertLane: NoLane,
          gesture: null,
          action,
          hasEagerState: update.hasEagerState,
          eagerState: update.eagerState,
          next: null as any
        };
        clone.next = baseQueueLast.next;
        baseQueueLast.next = clone;
        hook.baseQueue = clone;
      }
      update = update.next;
    } while (update !== firstRenderPhaseUpdate);
    if (!is(newState, hook.memoizedState)) {
      markWorkInProgressReceivedUpdate();
    }
    hook.memoizedState = newState;
    if (hook.baseQueue === null) {
      hook.baseState = newState;
    }
    queue.lastRenderedState = newState;
    const current = currentlyRenderingFiber.alternate;
    if (current !== null) {
      current.lanes = mergeLanes(current.lanes, renderLanes);
    }
  }
  return [newState, dispatch];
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
    if (__DEV__) {
      if (!didWarnUncachedGetSnapshot) {
        if (nextSnapshot !== getServerSnapshot()) {
          console.error("The result of getServerSnapshot should be cached to avoid an infinite loop");
          didWarnUncachedGetSnapshot = true;
        }
      }
    }
  } else {
    nextSnapshot = getSnapshot();
    if (__DEV__) {
      if (!didWarnUncachedGetSnapshot) {
        const cachedSnapshot = getSnapshot();
        if (!is(nextSnapshot, cachedSnapshot)) {
          console.error("The result of getSnapshot should be cached to avoid an infinite loop");
          didWarnUncachedGetSnapshot = true;
        }
      }
    }
    const root: FiberRoot | null = getWorkInProgressRoot();
    if (root === null) {
      throw new Error("Expected a work-in-progress root. This is a bug in React. Please file an issue.");
    }
    const rootRenderLanes = getWorkInProgressRootRenderLanes();
    if (!includesBlockingLane(rootRenderLanes)) {
      pushStoreConsistencyCheck(fiber, getSnapshot, nextSnapshot);
    }
  }
  hook.memoizedState = nextSnapshot;
  const inst: StoreInstance<T> = {
    value: nextSnapshot,
    getSnapshot
  };
  hook.queue = inst;
  mountEffect(() => subscribeToStore(fiber, inst, subscribe), [subscribe]);
  fiber.flags |= PassiveEffect;
  pushSimpleEffect(HookHasEffect | HookPassive, createEffectInstance(), () => updateStoreInstance(fiber, inst, nextSnapshot, getSnapshot), null);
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
    if (__DEV__) {
      if (!didWarnUncachedGetSnapshot) {
        const cachedSnapshot = getSnapshot();
        if (!is(nextSnapshot, cachedSnapshot)) {
          console.error("The result of getSnapshot should be cached to avoid an infinite loop");
          didWarnUncachedGetSnapshot = true;
        }
      }
    }
  }
  const prevSnapshot = (currentHook || hook).memoizedState;
  const snapshotChanged = !is(prevSnapshot, nextSnapshot);
  if (snapshotChanged) {
    hook.memoizedState = nextSnapshot;
    markWorkInProgressReceivedUpdate();
  }
  const inst = hook.queue;
  updateEffect(() => subscribeToStore(fiber, inst, subscribe), [subscribe]);
  const storeChanged = inst.getSnapshot !== getSnapshot || snapshotChanged || workInProgressHook !== null && (workInProgressHook.memoizedState.tag & HookHasEffect) !== HookNoFlags;
  pushSimpleEffect(storeChanged ? HookHasEffect | HookPassive : HookPassive, createEffectInstance(), () => updateStoreInstance(fiber, inst, nextSnapshot, getSnapshot), null);
  if (storeChanged) {
    fiber.flags |= PassiveEffect;
    const root: FiberRoot | null = getWorkInProgressRoot();
    if (root === null) {
      throw new Error("Expected a work-in-progress root. This is a bug in React. Please file an issue.");
    }
    if (!isHydrating && !includesBlockingLane(renderLanes)) {
      pushStoreConsistencyCheck(fiber, getSnapshot, nextSnapshot);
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
  let componentUpdateQueue: null | FunctionComponentUpdateQueue = currentlyRenderingFiber.updateQueue as any;
  if (componentUpdateQueue === null) {
    componentUpdateQueue = createFunctionComponentUpdateQueue();
    currentlyRenderingFiber.updateQueue = componentUpdateQueue as any;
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
function subscribeToStore<T>(fiber: Fiber, inst: StoreInstance<T>, subscribe: (arg0: () => void) => () => void): any {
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
    const initialStateInitializer = initialState;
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
  const queue: UpdateQueue<S, BasicStateAction<S>> = {
    pending: null,
    lanes: NoLanes,
    dispatch: null,
    lastRenderedReducer: basicStateReducer,
    lastRenderedState: initialState as any
  };
  hook.queue = queue;
  return hook;
}
function mountState<S>(initialState: (() => S) | S): [S, Dispatch<BasicStateAction<S>>] {
  const hook = mountStateImpl(initialState);
  const queue = hook.queue;
  const dispatch: Dispatch<BasicStateAction<S>> = () => dispatchSetState(currentlyRenderingFiber, queue) as any;
  queue.dispatch = dispatch;
  return [hook.memoizedState, dispatch];
}
function updateState<S>(initialState: (() => S) | S): [S, Dispatch<BasicStateAction<S>>] {
  return updateReducer(basicStateReducer, initialState);
}
function rerenderState<S>(initialState: (() => S) | S): [S, Dispatch<BasicStateAction<S>>] {
  return rerenderReducer(basicStateReducer, initialState);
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
  const dispatch: (arg0: A) => void = () => dispatchOptimisticSetState(currentlyRenderingFiber, true, queue) as any;
  queue.dispatch = dispatch;
  return [passthrough, dispatch];
}
function updateOptimistic<S, A>(passthrough: S, reducer: ((arg0: S, arg1: A) => S) | null | undefined): [S, (arg0: A) => void] {
  const hook = updateWorkInProgressHook();
  return updateOptimisticImpl(hook, currentHook as any as Hook, passthrough, reducer);
}
function updateOptimisticImpl<S, A>(hook: Hook, current: Hook | null, passthrough: S, reducer: ((arg0: S, arg1: A) => S) | null | undefined): [S, (arg0: A) => void] {
  hook.baseState = passthrough;
  const resolvedReducer: (arg0: S, arg1: A) => S = typeof reducer === "function" ? reducer : basicStateReducer as any;
  return updateReducerImpl(hook, currentHook as any as Hook, resolvedReducer);
}
function rerenderOptimistic<S, A>(passthrough: S, reducer: ((arg0: S, arg1: A) => S) | null | undefined): [S, (arg0: A) => void] {
  const hook = updateWorkInProgressHook();
  if (currentHook !== null) {
    return updateOptimisticImpl(hook, currentHook as any as Hook, passthrough, reducer);
  }
  hook.baseState = passthrough;
  const dispatch = hook.queue.dispatch;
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
  value: any;
  reason: any;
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
  const actionNode: ActionStateQueueNode<S, P> = {
    payload,
    action: currentAction,
    next: null as any,
    isTransition: true,
    status: "pending",
    value: null,
    reason: null,
    listeners: [],
    then(listener) {
      actionNode.listeners.push(listener);
    }
  };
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
    const currentTransition: Transition = {} as any;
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
    if (__DEV__) {
      currentTransition._updatedFibers = new Set();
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
        if (__DEV__) {
          if (prevTransition.types !== null && prevTransition.types !== currentTransition.types) {
            console.error("We expected inner Transitions to have transferred the outer types set and " + "that you cannot add to the outer Transition while inside the inner." + "This is a bug in React.");
          }
        }
        prevTransition.types = currentTransition.types;
      }
      ReactSharedInternals.T = prevTransition;
      if (__DEV__) {
        if (prevTransition === null && currentTransition._updatedFibers) {
          const updatedFibersCount = currentTransition._updatedFibers.size;
          currentTransition._updatedFibers.clear();
          if (updatedFibersCount > 10) {
            console.warn("Detected a large number of updates inside startTransition. " + "If this is due to a subscription please re-write it to use React provided hooks. " + "Otherwise concurrent mode guarantees are off the table.");
          }
        }
      }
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
  if (returnValue !== null && typeof returnValue === "object" && typeof returnValue.then === "function") {
    const thenable = returnValue as any as Thenable<Awaited<S>>;
    if (__DEV__) {
      ReactSharedInternals.asyncTransitions = ReactSharedInternals.asyncTransitions + 1;
      thenable.then(releaseAsyncTransition, releaseAsyncTransition);
    }
    thenable.then((nextState: Awaited<S>) => {
      onActionSuccess(actionQueue, node, nextState);
    }, (error: unknown) => onActionError(actionQueue, node, error));
    if (__DEV__) {
      if (!node.isTransition) {
        console.error("An async function with useActionState was called outside of a transition. " + "This is likely not what you intended (for example, isPending will not update " + "correctly). Either call the returned function inside startTransition, or pass it " + "to an `action` or `formAction` prop.");
      }
    }
  } else {
    const nextState = returnValue as any as Awaited<S>;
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
    const root: FiberRoot = getWorkInProgressRoot() as any;
    const ssrFormState = root.formState;
    if (ssrFormState !== null) {
      const isMatching = tryToClaimNextHydratableFormMarkerInstance(currentlyRenderingFiber);
      if (isMatching) {
        initialState = ssrFormState[0];
      }
    }
  }
  const stateHook = mountWorkInProgressHook();
  stateHook.memoizedState = stateHook.baseState = initialState;
  const stateQueue = {
    pending: null,
    lanes: NoLanes,
    dispatch: null as any,
    lastRenderedReducer: actionStateReducer,
    lastRenderedState: initialState
  };
  stateHook.queue = stateQueue;
  const setState: Dispatch<S | Awaited<S>> = () => dispatchSetState(currentlyRenderingFiber, stateQueue as any as UpdateQueue<S | Awaited<S>, S | Awaited<S>>) as any;
  stateQueue.dispatch = setState;
  const pendingStateHook = mountStateImpl(false as Thenable<boolean> | boolean);
  const setPendingState: (arg0: boolean) => void = () => dispatchOptimisticSetState(currentlyRenderingFiber, false, pendingStateHook.queue as any as UpdateQueue<S | Awaited<S>, S | Awaited<S>>) as any;
  const actionQueueHook = mountWorkInProgressHook();
  const actionQueue: ActionStateQueue<S, P> = {
    state: initialState,
    dispatch: null as any,
    action,
    pending: null
  };
  actionQueueHook.queue = actionQueue;
  const dispatch = (dispatchActionState as any).bind(null, currentlyRenderingFiber, actionQueue, setPendingState, setState);
  actionQueue.dispatch = dispatch;
  actionQueueHook.memoizedState = action;
  return [initialState, dispatch, false];
}
function updateActionState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
  const stateHook = updateWorkInProgressHook();
  const currentStateHook = currentHook as any as Hook;
  return updateActionStateImpl(stateHook, currentStateHook, action, initialState, permalink);
}
function updateActionStateImpl<S, P>(stateHook: Hook, currentStateHook: Hook, action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
  const [actionResult] = updateReducerImpl(stateHook, currentStateHook, actionStateReducer);
  const [isPending] = updateState(false);
  let state: Awaited<S>;
  if (typeof actionResult === "object" && actionResult !== null && typeof actionResult.then === "function") {
    try {
      state = useThenable(actionResult as any as Thenable<Awaited<S>>);
    } catch (x) {
      if (x === SuspenseException) {
        throw SuspenseActionException;
      } else {
        throw x;
      }
    }
  } else {
    state = actionResult as any;
  }
  const actionQueueHook = updateWorkInProgressHook();
  const actionQueue = actionQueueHook.queue;
  const dispatch = actionQueue.dispatch;
  const prevAction = actionQueueHook.memoizedState;
  if (action !== prevAction) {
    currentlyRenderingFiber.flags |= PassiveEffect;
    pushSimpleEffect(HookHasEffect | HookPassive, createEffectInstance(), () => actionStateActionEffect(actionQueue, action), null);
  }
  return [state, dispatch, isPending];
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
  const state: Awaited<S> = stateHook.memoizedState;
  const actionQueueHook = updateWorkInProgressHook();
  const actionQueue = actionQueueHook.queue;
  const dispatch = actionQueue.dispatch;
  actionQueueHook.memoizedState = action;
  return [state, dispatch, false];
}
function pushSimpleEffect(tag: HookFlags, inst: EffectInstance, create: () => (() => void) | void, deps: Array<unknown> | void | null): Effect {
  const effect: Effect = {
    tag,
    create,
    deps,
    inst,
    next: null as any
  };
  return pushEffectImpl(effect);
}
function pushEffectImpl(effect: Effect): Effect {
  let componentUpdateQueue: null | FunctionComponentUpdateQueue = currentlyRenderingFiber.updateQueue as any;
  if (componentUpdateQueue === null) {
    componentUpdateQueue = createFunctionComponentUpdateQueue();
    currentlyRenderingFiber.updateQueue = componentUpdateQueue as any;
  }
  const lastEffect = componentUpdateQueue.lastEffect;
  if (lastEffect === null) {
    componentUpdateQueue.lastEffect = effect.next = effect;
  } else {
    const firstEffect = lastEffect.next;
    lastEffect.next = effect;
    effect.next = firstEffect;
    componentUpdateQueue.lastEffect = effect;
  }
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
  return hook.memoizedState;
}
function mountEffectImpl(fiberFlags: Flags, hookFlags: HookFlags, create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
  const hook = mountWorkInProgressHook();
  const nextDeps = deps === undefined ? null : deps;
  currentlyRenderingFiber.flags |= fiberFlags;
  hook.memoizedState = pushSimpleEffect(HookHasEffect | hookFlags, createEffectInstance(), create, nextDeps);
}
function updateEffectImpl(fiberFlags: Flags, hookFlags: HookFlags, create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
  const hook = updateWorkInProgressHook();
  const nextDeps = deps === undefined ? null : deps;
  const effect: Effect = hook.memoizedState;
  const inst = effect.inst;
  if (currentHook !== null) {
    if (nextDeps !== null) {
      const prevEffect: Effect = currentHook.memoizedState;
      const prevDeps = prevEffect.deps;
      if (areHookInputsEqual(nextDeps, prevDeps)) {
        hook.memoizedState = pushSimpleEffect(hookFlags, inst, create, nextDeps);
        return;
      }
    }
  }
  currentlyRenderingFiber.flags |= fiberFlags;
  hook.memoizedState = pushSimpleEffect(HookHasEffect | hookFlags, inst, create, nextDeps);
}
function mountEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
  if (__DEV__ && (currentlyRenderingFiber.mode & StrictEffectsMode) !== NoMode) {
    mountEffectImpl(MountPassiveDevEffect | PassiveEffect | PassiveStaticEffect, HookPassive, create, deps);
  } else {
    mountEffectImpl(PassiveEffect | PassiveStaticEffect, HookPassive, create, deps);
  }
}
function updateEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
  updateEffectImpl(PassiveEffect, HookPassive, create, deps);
}
function useEffectEventImpl<Args, Return, F extends () => Return>(payload: EventFunctionPayload<Args, Return, F>) {
  currentlyRenderingFiber.flags |= UpdateEffect;
  let componentUpdateQueue: null | FunctionComponentUpdateQueue = currentlyRenderingFiber.updateQueue as any;
  if (componentUpdateQueue === null) {
    componentUpdateQueue = createFunctionComponentUpdateQueue();
    currentlyRenderingFiber.updateQueue = componentUpdateQueue as any;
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
  return function eventFn(...args: Array<any>): any {
    if (isInvalidExecutionContextForEventFunction()) {
      throw new Error("A function wrapped in useEffectEvent can't be called during rendering.");
    }
    return ref.impl(...args);
  };
}
function updateEvent<Args, Return, F extends () => Return>(callback: F): F {
  const hook = updateWorkInProgressHook();
  const ref = hook.memoizedState;
  useEffectEventImpl({
    ref,
    nextImpl: callback
  });
  return function eventFn(...args: Array<any>): any {
    if (isInvalidExecutionContextForEventFunction()) {
      throw new Error("A function wrapped in useEffectEvent can't be called during rendering.");
    }
    return ref.impl(...args);
  };
}
function mountInsertionEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
  mountEffectImpl(UpdateEffect, HookInsertion, create, deps);
}
function updateInsertionEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
  return updateEffectImpl(UpdateEffect, HookInsertion, create, deps);
}
function mountLayoutEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
  let fiberFlags: Flags = UpdateEffect | LayoutStaticEffect;
  if (__DEV__ && (currentlyRenderingFiber.mode & StrictEffectsMode) !== NoMode) {
    fiberFlags |= MountLayoutDevEffect;
  }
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
    if (__DEV__) {
      if (!refObject.hasOwnProperty("current")) {
        console.error("Expected useImperativeHandle() first argument to either be a " + "ref callback or React.createRef() object. Instead received: %s.", "an object with keys {" + Object.keys(refObject).join(", ") + "}");
      }
    }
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
  if (__DEV__) {
    if (typeof create !== "function") {
      console.error("Expected useImperativeHandle() second argument to be a function " + "that creates a handle. Instead received: %s.", create !== null ? typeof create : "null");
    }
  }
  const effectDeps = deps !== null && deps !== undefined ? deps.concat([ref]) : null;
  let fiberFlags: Flags = UpdateEffect | LayoutStaticEffect;
  if (__DEV__ && (currentlyRenderingFiber.mode & StrictEffectsMode) !== NoMode) {
    fiberFlags |= MountLayoutDevEffect;
  }
  mountEffectImpl(fiberFlags, HookLayout, () => imperativeHandleEffect(create, ref), effectDeps);
}
function updateImperativeHandle<T>(ref: {
  current: T | null;
} | ((inst: T | null) => unknown) | null | void, create: () => T, deps: Array<unknown> | void | null): void {
  if (__DEV__) {
    if (typeof create !== "function") {
      console.error("Expected useImperativeHandle() second argument to be a function " + "that creates a handle. Instead received: %s.", create !== null ? typeof create : "null");
    }
  }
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
    const prevDeps: Array<unknown> | null = prevState[1];
    if (areHookInputsEqual(nextDeps, prevDeps)) {
      return prevState[0];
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
    const prevDeps: Array<unknown> | null = prevState[1];
    if (areHookInputsEqual(nextDeps, prevDeps)) {
      return prevState[0];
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
  const resolvedCurrentHook: Hook = currentHook as any;
  const prevState: DeferredValueState<T> = resolvedCurrentHook.memoizedState;
  return updateDeferredValueImpl(hook, prevState.value, prevState.isInitial, value, initialValue);
}
function rerenderDeferredValue<T>(value: T, initialValue?: T): T {
  const hook = updateWorkInProgressHook();
  if (currentHook === null) {
    return mountDeferredValueImpl(hook, value, initialValue);
  } else {
    const prevState: DeferredValueState<T> = currentHook.memoizedState;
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
    currentlyRenderingFiber.lanes = mergeLanes(currentlyRenderingFiber.lanes, deferredLane);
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
      currentlyRenderingFiber.lanes = mergeLanes(currentlyRenderingFiber.lanes, deferredLane);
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
  if (__DEV__) {
    ReactSharedInternals.asyncTransitions = ReactSharedInternals.asyncTransitions - 1;
  }
}
function startTransition<S>(fiber: Fiber, queue: UpdateQueue<S | Thenable<S>, BasicStateAction<S | Thenable<S>>>, pendingState: S, finishedState: S, callback: () => unknown, options: StartTransitionOptions | undefined): void {
  const previousPriority = getCurrentUpdatePriority();
  setCurrentUpdatePriority(higherEventPriority(previousPriority, ContinuousEventPriority));
  const prevTransition = ReactSharedInternals.T;
  const currentTransition: Transition = {} as any;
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
  if (__DEV__) {
    currentTransition._updatedFibers = new Set();
  }
  ReactSharedInternals.T = currentTransition;
  dispatchOptimisticSetState(fiber, false, queue, pendingState);
  try {
    const returnValue = callback();
    const onStartTransitionFinish = ReactSharedInternals.S;
    if (onStartTransitionFinish !== null) {
      onStartTransitionFinish(currentTransition, returnValue);
    }
    if (returnValue !== null && typeof returnValue === "object" && typeof returnValue.then === "function") {
      const thenable = returnValue as any as Thenable<unknown>;
      if (__DEV__) {
        ReactSharedInternals.asyncTransitions = ReactSharedInternals.asyncTransitions + 1;
        thenable.then(releaseAsyncTransition, releaseAsyncTransition);
      }
      const thenableForFinishedState = chainThenableValue(thenable, finishedState);
      dispatchSetStateInternal(fiber, queue, thenableForFinishedState as any, requestUpdateLane(fiber));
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
      if (__DEV__) {
        if (prevTransition.types !== null && prevTransition.types !== currentTransition.types) {
          console.error("We expected inner Transitions to have transferred the outer types set and " + "that you cannot add to the outer Transition while inside the inner." + "This is a bug in React.");
        }
      }
      prevTransition.types = currentTransition.types;
    }
    ReactSharedInternals.T = prevTransition;
    if (__DEV__) {
      if (prevTransition === null && currentTransition._updatedFibers) {
        const updatedFibersCount = currentTransition._updatedFibers.size;
        currentTransition._updatedFibers.clear();
        if (updatedFibersCount > 10) {
          console.warn("Detected a large number of updates inside startTransition. " + "If this is due to a subscription please re-write it to use React provided hooks. " + "Otherwise concurrent mode guarantees are off the table.");
        }
      }
    }
  }
}
const noop = () => {};
export function startHostTransition<F>(formFiber: Fiber, pendingState: TransitionStatus, action: ((arg0: F) => unknown) | null, formData: F): void {
  if (formFiber.tag !== HostComponent) {
    throw new Error("Expected the form instance to be a HostComponent. This " + "is a bug in React.");
  }
  const stateHook = ensureFormComponentIsStateful(formFiber);
  const queue: UpdateQueue<Thenable<TransitionStatus> | TransitionStatus, BasicStateAction<Thenable<TransitionStatus> | TransitionStatus>> = stateHook.queue;
  startHostActionTimer(formFiber);
  startTransition(formFiber, queue, pendingState, NoPendingHostTransition, action === null ? noop : () => {
    requestFormReset(formFiber);
    return action(formData);
  });
}
function ensureFormComponentIsStateful(formFiber: Fiber) {
  const existingStateHook: Hook | null = formFiber.memoizedState;
  if (existingStateHook !== null) {
    return existingStateHook;
  }
  const newQueue: UpdateQueue<Thenable<TransitionStatus> | TransitionStatus, BasicStateAction<Thenable<TransitionStatus> | TransitionStatus>> = {
    pending: null,
    lanes: NoLanes,
    dispatch: null as any,
    lastRenderedReducer: basicStateReducer,
    lastRenderedState: NoPendingHostTransition
  };
  const stateHook: Hook = {
    memoizedState: NoPendingHostTransition,
    baseState: NoPendingHostTransition,
    baseQueue: null,
    queue: newQueue,
    next: null
  };
  const initialResetState = {};
  const newResetStateQueue: UpdateQueue<Object, Object> = {
    pending: null,
    lanes: NoLanes,
    dispatch: null as any,
    lastRenderedReducer: basicStateReducer,
    lastRenderedState: initialResetState
  };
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
    if (__DEV__) {
      console.error("requestFormReset was called outside a transition or action. To " + "fix, move to an action, or wrap with startTransition.");
    }
  } else if (enableGestureTransition && transition.gesture) {
    throw new Error("Cannot requestFormReset() inside a startGestureTransition. " + "There should be no side-effects associated with starting a " + "Gesture until its Action is invoked. Move side-effects to the " + "Action instead.");
  }
  let stateHook: Hook = ensureFormComponentIsStateful(formFiber);
  const newResetState = {};
  if (stateHook.next === null) {
    stateHook = (formFiber.alternate as any).memoizedState;
  }
  const resetStateHook: Hook = stateHook.next as any;
  const resetStateQueue = resetStateHook.queue;
  dispatchSetStateInternal(formFiber, resetStateQueue, newResetState, requestUpdateLane(formFiber));
}
function mountTransition(): [boolean, (callback: () => void, options: StartTransitionOptions | undefined) => void] {
  const stateHook = mountStateImpl(false as Thenable<boolean> | boolean);
  const start = () => startTransition(currentlyRenderingFiber, stateHook.queue, true, false, () => {});
  const hook = mountWorkInProgressHook();
  hook.memoizedState = start;
  return [false, start];
}
function updateTransition(): [boolean, (callback: () => void, options: StartTransitionOptions | undefined) => void] {
  const [booleanOrThenable] = updateState(false);
  const hook = updateWorkInProgressHook();
  const start = hook.memoizedState;
  const isPending = typeof booleanOrThenable === "boolean" ? booleanOrThenable : useThenable(booleanOrThenable);
  return [isPending, start];
}
function rerenderTransition(): [boolean, (callback: () => void, options: StartTransitionOptions | undefined) => void] {
  const [booleanOrThenable] = rerenderState(false);
  const hook = updateWorkInProgressHook();
  const start = hook.memoizedState;
  const isPending = typeof booleanOrThenable === "boolean" ? booleanOrThenable : useThenable(booleanOrThenable);
  return [isPending, start];
}
function useHostTransitionStatus(): TransitionStatus {
  return readContext(HostTransitionContext);
}
function mountId(): string {
  const hook = mountWorkInProgressHook();
  const root = getWorkInProgressRoot() as any as FiberRoot;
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
  const id: string = hook.memoizedState;
  return id;
}
function dispatchReducerAction<S, A>(fiber: Fiber, queue: UpdateQueue<S, A>, action: A, ...args: Array<any>): void {
  if (__DEV__) {
    if (typeof args[0] === "function") {
      console.error("State updates from the useState() and useReducer() Hooks don't support the " + "second callback argument. To execute a side effect after " + "rendering, declare it in the component body with useEffect().");
    }
  }
  const lane = requestUpdateLane(fiber);
  const update: Update<S, A> = {
    lane,
    revertLane: NoLane,
    gesture: null,
    action,
    hasEagerState: false,
    eagerState: null,
    next: null as any
  };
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
function dispatchSetState<S, A>(fiber: Fiber, queue: UpdateQueue<S, A>, action: A, ...args: Array<any>): void {
  if (__DEV__) {
    if (typeof args[0] === "function") {
      console.error("State updates from the useState() and useReducer() Hooks don't support the " + "second callback argument. To execute a side effect after " + "rendering, declare it in the component body with useEffect().");
    }
  }
  const lane = requestUpdateLane(fiber);
  const didScheduleUpdate = dispatchSetStateInternal(fiber, queue, action, lane);
  if (didScheduleUpdate) {
    startUpdateTimerByLane(lane, "setState()", fiber);
  }
  markUpdateInDevTools(fiber, lane, action);
}
function dispatchSetStateInternal<S, A>(fiber: Fiber, queue: UpdateQueue<S, A>, action: A, lane: Lane): boolean {
  const update: Update<S, A> = {
    lane,
    revertLane: NoLane,
    gesture: null,
    action,
    hasEagerState: false,
    eagerState: null,
    next: null as any
  };
  if (isRenderPhaseUpdate(fiber)) {
    enqueueRenderPhaseUpdate(queue, update);
  } else {
    const alternate = fiber.alternate;
    if (fiber.lanes === NoLanes && (alternate === null || alternate.lanes === NoLanes)) {
      const lastRenderedReducer = queue.lastRenderedReducer;
      if (lastRenderedReducer !== null) {
        let prevDispatcher: any = null;
        if (__DEV__) {
          prevDispatcher = ReactSharedInternals.H;
          ReactSharedInternals.H = InvalidNestedHooksDispatcherOnUpdateInDEV;
        }
        try {
          const currentState: S = queue.lastRenderedState as any;
          const eagerState = lastRenderedReducer(currentState, action);
          update.hasEagerState = true;
          update.eagerState = eagerState;
          if (is(eagerState, currentState)) {
            enqueueConcurrentHookUpdateAndEagerlyBailout(fiber, queue, update);
            return false;
          }
        } catch (error) {} finally {
          if (__DEV__) {
            ReactSharedInternals.H = prevDispatcher;
          }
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
  if (__DEV__) {
    if (transition === null) {
      if (peekEntangledActionLane() !== NoLane) {} else {
        console.error("An optimistic state update occurred outside a transition or " + "action. To fix, move the update to an action, or wrap " + "with startTransition.");
      }
    }
  }
  const lane = enableGestureTransition && transition !== null && transition.gesture ? GestureLane : SyncLane;
  const update: Update<S, A> = {
    lane: lane,
    revertLane: requestTransitionLane(transition),
    gesture: null,
    action,
    hasEagerState: false,
    eagerState: null,
    next: null as any
  };
  if (isRenderPhaseUpdate(fiber)) {
    if (throwIfDuringRender) {
      throw new Error("Cannot update optimistic state while rendering.");
    } else {
      if (__DEV__) {
        console.error("Cannot call startTransition while rendering.");
      }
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
          const gesture = update.gesture = scheduleGesture(root, provider);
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
export const ContextOnlyDispatcher: Dispatcher = {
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
};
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
if (__DEV__) {
  const warnInvalidContextAccess = () => {
    console.error("Context can only be read while React is rendering. " + "In classes, you can read it in the render method or getDerivedStateFromProps. " + "In function components, you can read it directly in the function body, but not " + "inside Hooks like useReducer() or useMemo().");
  };
  const warnInvalidHookAccess = () => {
    console.error("Do not call Hooks inside useEffect(...), useMemo(...), or other built-in Hooks. " + "You can only call Hooks at the top level of your React function. " + "For more information, see " + "https://react.dev/link/rules-of-hooks");
  };
  HooksDispatcherOnMountInDEV = {
    readContext<T>(context: ReactContext<T>): T {
      return readContext(context);
    },
    use,
    useCallback<T>(callback: T, deps: Array<unknown> | void | null): T {
      currentHookNameInDev = "useCallback";
      mountHookTypesDev();
      checkDepsAreArrayDev(deps);
      return mountCallback(callback, deps);
    },
    useContext<T>(context: ReactContext<T>): T {
      currentHookNameInDev = "useContext";
      mountHookTypesDev();
      return readContext(context);
    },
    useEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useEffect";
      mountHookTypesDev();
      checkDepsAreArrayDev(deps);
      return mountEffect(create, deps);
    },
    useImperativeHandle<T>(ref: {
      current: T | null;
    } | ((inst: T | null) => unknown) | null | void, create: () => T, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useImperativeHandle";
      mountHookTypesDev();
      checkDepsAreArrayDev(deps);
      return mountImperativeHandle(ref, create, deps);
    },
    useInsertionEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useInsertionEffect";
      mountHookTypesDev();
      checkDepsAreArrayDev(deps);
      return mountInsertionEffect(create, deps);
    },
    useLayoutEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useLayoutEffect";
      mountHookTypesDev();
      checkDepsAreArrayDev(deps);
      return mountLayoutEffect(create, deps);
    },
    useMemo<T>(create: () => T, deps: Array<unknown> | void | null): T {
      currentHookNameInDev = "useMemo";
      mountHookTypesDev();
      checkDepsAreArrayDev(deps);
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnMountInDEV;
      try {
        return mountMemo(create, deps);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useReducer<S, I, A>(reducer: (arg0: S, arg1: A) => S, initialArg: I, init?: (arg0: I) => S): [S, Dispatch<A>] {
      currentHookNameInDev = "useReducer";
      mountHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnMountInDEV;
      try {
        return mountReducer(reducer, initialArg, init);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useRef<T>(initialValue: T): {
      current: T;
    } {
      currentHookNameInDev = "useRef";
      mountHookTypesDev();
      return mountRef(initialValue);
    },
    useState<S>(initialState: (() => S) | S): [S, Dispatch<BasicStateAction<S>>] {
      currentHookNameInDev = "useState";
      mountHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnMountInDEV;
      try {
        return mountState(initialState);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useDebugValue<T>(value: T, formatterFn: ((value: T) => unknown) | null | undefined): void {
      currentHookNameInDev = "useDebugValue";
      mountHookTypesDev();
      return mountDebugValue(value, formatterFn);
    },
    useDeferredValue<T>(value: T, initialValue?: T): T {
      currentHookNameInDev = "useDeferredValue";
      mountHookTypesDev();
      return mountDeferredValue(value, initialValue);
    },
    useTransition(): [boolean, (arg0: () => void) => void] {
      currentHookNameInDev = "useTransition";
      mountHookTypesDev();
      return mountTransition();
    },
    useSyncExternalStore<T>(subscribe: (arg0: () => void) => () => void, getSnapshot: () => T, getServerSnapshot?: () => T): T {
      currentHookNameInDev = "useSyncExternalStore";
      mountHookTypesDev();
      return mountSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    },
    useId(): string {
      currentHookNameInDev = "useId";
      mountHookTypesDev();
      return mountId();
    },
    useFormState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
      currentHookNameInDev = "useFormState";
      mountHookTypesDev();
      warnOnUseFormStateInDev();
      return mountActionState(action, initialState, permalink);
    },
    useActionState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
      currentHookNameInDev = "useActionState";
      mountHookTypesDev();
      return mountActionState(action, initialState, permalink);
    },
    useOptimistic<S, A>(passthrough: S, reducer: ((arg0: S, arg1: A) => S) | null | undefined): [S, (arg0: A) => void] {
      currentHookNameInDev = "useOptimistic";
      mountHookTypesDev();
      return mountOptimistic(passthrough, reducer);
    },
    useHostTransitionStatus,
    useMemoCache,
    useEffectEvent<Args, Return, F extends () => Return>(callback: F): F {
      currentHookNameInDev = "useEffectEvent";
      mountHookTypesDev();
      return mountEvent(callback);
    }
  };
  HooksDispatcherOnMountWithHookTypesInDEV = {
    readContext<T>(context: ReactContext<T>): T {
      return readContext(context);
    },
    use,
    useCallback<T>(callback: T, deps: Array<unknown> | void | null): T {
      currentHookNameInDev = "useCallback";
      updateHookTypesDev();
      return mountCallback(callback, deps);
    },
    useContext<T>(context: ReactContext<T>): T {
      currentHookNameInDev = "useContext";
      updateHookTypesDev();
      return readContext(context);
    },
    useEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useEffect";
      updateHookTypesDev();
      return mountEffect(create, deps);
    },
    useImperativeHandle<T>(ref: {
      current: T | null;
    } | ((inst: T | null) => unknown) | null | void, create: () => T, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useImperativeHandle";
      updateHookTypesDev();
      return mountImperativeHandle(ref, create, deps);
    },
    useInsertionEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useInsertionEffect";
      updateHookTypesDev();
      return mountInsertionEffect(create, deps);
    },
    useLayoutEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useLayoutEffect";
      updateHookTypesDev();
      return mountLayoutEffect(create, deps);
    },
    useMemo<T>(create: () => T, deps: Array<unknown> | void | null): T {
      currentHookNameInDev = "useMemo";
      updateHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnMountInDEV;
      try {
        return mountMemo(create, deps);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useReducer<S, I, A>(reducer: (arg0: S, arg1: A) => S, initialArg: I, init?: (arg0: I) => S): [S, Dispatch<A>] {
      currentHookNameInDev = "useReducer";
      updateHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnMountInDEV;
      try {
        return mountReducer(reducer, initialArg, init);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useRef<T>(initialValue: T): {
      current: T;
    } {
      currentHookNameInDev = "useRef";
      updateHookTypesDev();
      return mountRef(initialValue);
    },
    useState<S>(initialState: (() => S) | S): [S, Dispatch<BasicStateAction<S>>] {
      currentHookNameInDev = "useState";
      updateHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnMountInDEV;
      try {
        return mountState(initialState);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useDebugValue<T>(value: T, formatterFn: ((value: T) => unknown) | null | undefined): void {
      currentHookNameInDev = "useDebugValue";
      updateHookTypesDev();
      return mountDebugValue(value, formatterFn);
    },
    useDeferredValue<T>(value: T, initialValue?: T): T {
      currentHookNameInDev = "useDeferredValue";
      updateHookTypesDev();
      return mountDeferredValue(value, initialValue);
    },
    useTransition(): [boolean, (arg0: () => void) => void] {
      currentHookNameInDev = "useTransition";
      updateHookTypesDev();
      return mountTransition();
    },
    useSyncExternalStore<T>(subscribe: (arg0: () => void) => () => void, getSnapshot: () => T, getServerSnapshot?: () => T): T {
      currentHookNameInDev = "useSyncExternalStore";
      updateHookTypesDev();
      return mountSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    },
    useId(): string {
      currentHookNameInDev = "useId";
      updateHookTypesDev();
      return mountId();
    },
    useActionState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
      currentHookNameInDev = "useActionState";
      updateHookTypesDev();
      return mountActionState(action, initialState, permalink);
    },
    useFormState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
      currentHookNameInDev = "useFormState";
      updateHookTypesDev();
      warnOnUseFormStateInDev();
      return mountActionState(action, initialState, permalink);
    },
    useOptimistic<S, A>(passthrough: S, reducer: ((arg0: S, arg1: A) => S) | null | undefined): [S, (arg0: A) => void] {
      currentHookNameInDev = "useOptimistic";
      updateHookTypesDev();
      return mountOptimistic(passthrough, reducer);
    },
    useHostTransitionStatus,
    useMemoCache,
    useEffectEvent<Args, Return, F extends () => Return>(callback: F): F {
      currentHookNameInDev = "useEffectEvent";
      updateHookTypesDev();
      return mountEvent(callback);
    }
  };
  HooksDispatcherOnUpdateInDEV = {
    readContext<T>(context: ReactContext<T>): T {
      return readContext(context);
    },
    use,
    useCallback<T>(callback: T, deps: Array<unknown> | void | null): T {
      currentHookNameInDev = "useCallback";
      updateHookTypesDev();
      return updateCallback(callback, deps);
    },
    useContext<T>(context: ReactContext<T>): T {
      currentHookNameInDev = "useContext";
      updateHookTypesDev();
      return readContext(context);
    },
    useEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useEffect";
      updateHookTypesDev();
      return updateEffect(create, deps);
    },
    useImperativeHandle<T>(ref: {
      current: T | null;
    } | ((inst: T | null) => unknown) | null | void, create: () => T, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useImperativeHandle";
      updateHookTypesDev();
      return updateImperativeHandle(ref, create, deps);
    },
    useInsertionEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useInsertionEffect";
      updateHookTypesDev();
      return updateInsertionEffect(create, deps);
    },
    useLayoutEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useLayoutEffect";
      updateHookTypesDev();
      return updateLayoutEffect(create, deps);
    },
    useMemo<T>(create: () => T, deps: Array<unknown> | void | null): T {
      currentHookNameInDev = "useMemo";
      updateHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnUpdateInDEV;
      try {
        return updateMemo(create, deps);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useReducer<S, I, A>(reducer: (arg0: S, arg1: A) => S, initialArg: I, init?: (arg0: I) => S): [S, Dispatch<A>] {
      currentHookNameInDev = "useReducer";
      updateHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnUpdateInDEV;
      try {
        return updateReducer(reducer, initialArg, init);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useRef<T>(initialValue: T): {
      current: T;
    } {
      currentHookNameInDev = "useRef";
      updateHookTypesDev();
      return updateRef(initialValue);
    },
    useState<S>(initialState: (() => S) | S): [S, Dispatch<BasicStateAction<S>>] {
      currentHookNameInDev = "useState";
      updateHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnUpdateInDEV;
      try {
        return updateState(initialState);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useDebugValue<T>(value: T, formatterFn: ((value: T) => unknown) | null | undefined): void {
      currentHookNameInDev = "useDebugValue";
      updateHookTypesDev();
      return mountDebugValue(value, formatterFn);
    },
    useDeferredValue<T>(value: T, initialValue?: T): T {
      currentHookNameInDev = "useDeferredValue";
      updateHookTypesDev();
      return updateDeferredValue(value, initialValue);
    },
    useTransition(): [boolean, (arg0: () => void) => void] {
      currentHookNameInDev = "useTransition";
      updateHookTypesDev();
      return updateTransition();
    },
    useSyncExternalStore<T>(subscribe: (arg0: () => void) => () => void, getSnapshot: () => T, getServerSnapshot?: () => T): T {
      currentHookNameInDev = "useSyncExternalStore";
      updateHookTypesDev();
      return updateSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    },
    useId(): string {
      currentHookNameInDev = "useId";
      updateHookTypesDev();
      return updateId();
    },
    useFormState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
      currentHookNameInDev = "useFormState";
      updateHookTypesDev();
      warnOnUseFormStateInDev();
      return updateActionState(action, initialState, permalink);
    },
    useActionState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
      currentHookNameInDev = "useActionState";
      updateHookTypesDev();
      return updateActionState(action, initialState, permalink);
    },
    useOptimistic<S, A>(passthrough: S, reducer: ((arg0: S, arg1: A) => S) | null | undefined): [S, (arg0: A) => void] {
      currentHookNameInDev = "useOptimistic";
      updateHookTypesDev();
      return updateOptimistic(passthrough, reducer);
    },
    useHostTransitionStatus,
    useMemoCache,
    useEffectEvent<Args, Return, F extends () => Return>(callback: F): F {
      currentHookNameInDev = "useEffectEvent";
      updateHookTypesDev();
      return updateEvent(callback);
    }
  };
  HooksDispatcherOnRerenderInDEV = {
    readContext<T>(context: ReactContext<T>): T {
      return readContext(context);
    },
    use,
    useCallback<T>(callback: T, deps: Array<unknown> | void | null): T {
      currentHookNameInDev = "useCallback";
      updateHookTypesDev();
      return updateCallback(callback, deps);
    },
    useContext<T>(context: ReactContext<T>): T {
      currentHookNameInDev = "useContext";
      updateHookTypesDev();
      return readContext(context);
    },
    useEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useEffect";
      updateHookTypesDev();
      return updateEffect(create, deps);
    },
    useImperativeHandle<T>(ref: {
      current: T | null;
    } | ((inst: T | null) => unknown) | null | void, create: () => T, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useImperativeHandle";
      updateHookTypesDev();
      return updateImperativeHandle(ref, create, deps);
    },
    useInsertionEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useInsertionEffect";
      updateHookTypesDev();
      return updateInsertionEffect(create, deps);
    },
    useLayoutEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useLayoutEffect";
      updateHookTypesDev();
      return updateLayoutEffect(create, deps);
    },
    useMemo<T>(create: () => T, deps: Array<unknown> | void | null): T {
      currentHookNameInDev = "useMemo";
      updateHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnRerenderInDEV;
      try {
        return updateMemo(create, deps);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useReducer<S, I, A>(reducer: (arg0: S, arg1: A) => S, initialArg: I, init?: (arg0: I) => S): [S, Dispatch<A>] {
      currentHookNameInDev = "useReducer";
      updateHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnRerenderInDEV;
      try {
        return rerenderReducer(reducer, initialArg, init);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useRef<T>(initialValue: T): {
      current: T;
    } {
      currentHookNameInDev = "useRef";
      updateHookTypesDev();
      return updateRef(initialValue);
    },
    useState<S>(initialState: (() => S) | S): [S, Dispatch<BasicStateAction<S>>] {
      currentHookNameInDev = "useState";
      updateHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnRerenderInDEV;
      try {
        return rerenderState(initialState);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useDebugValue<T>(value: T, formatterFn: ((value: T) => unknown) | null | undefined): void {
      currentHookNameInDev = "useDebugValue";
      updateHookTypesDev();
      return mountDebugValue(value, formatterFn);
    },
    useDeferredValue<T>(value: T, initialValue?: T): T {
      currentHookNameInDev = "useDeferredValue";
      updateHookTypesDev();
      return rerenderDeferredValue(value, initialValue);
    },
    useTransition(): [boolean, (arg0: () => void) => void] {
      currentHookNameInDev = "useTransition";
      updateHookTypesDev();
      return rerenderTransition();
    },
    useSyncExternalStore<T>(subscribe: (arg0: () => void) => () => void, getSnapshot: () => T, getServerSnapshot?: () => T): T {
      currentHookNameInDev = "useSyncExternalStore";
      updateHookTypesDev();
      return updateSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    },
    useId(): string {
      currentHookNameInDev = "useId";
      updateHookTypesDev();
      return updateId();
    },
    useFormState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
      currentHookNameInDev = "useFormState";
      updateHookTypesDev();
      warnOnUseFormStateInDev();
      return rerenderActionState(action, initialState, permalink);
    },
    useActionState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
      currentHookNameInDev = "useActionState";
      updateHookTypesDev();
      return rerenderActionState(action, initialState, permalink);
    },
    useOptimistic<S, A>(passthrough: S, reducer: ((arg0: S, arg1: A) => S) | null | undefined): [S, (arg0: A) => void] {
      currentHookNameInDev = "useOptimistic";
      updateHookTypesDev();
      return rerenderOptimistic(passthrough, reducer);
    },
    useHostTransitionStatus,
    useMemoCache,
    useEffectEvent<Args, Return, F extends () => Return>(callback: F): F {
      currentHookNameInDev = "useEffectEvent";
      updateHookTypesDev();
      return updateEvent(callback);
    }
  };
  InvalidNestedHooksDispatcherOnMountInDEV = {
    readContext<T>(context: ReactContext<T>): T {
      warnInvalidContextAccess();
      return readContext(context);
    },
    use<T>(usable: Usable<T>): T {
      warnInvalidHookAccess();
      return use(usable);
    },
    useCallback<T>(callback: T, deps: Array<unknown> | void | null): T {
      currentHookNameInDev = "useCallback";
      warnInvalidHookAccess();
      mountHookTypesDev();
      return mountCallback(callback, deps);
    },
    useContext<T>(context: ReactContext<T>): T {
      currentHookNameInDev = "useContext";
      warnInvalidHookAccess();
      mountHookTypesDev();
      return readContext(context);
    },
    useEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useEffect";
      warnInvalidHookAccess();
      mountHookTypesDev();
      return mountEffect(create, deps);
    },
    useImperativeHandle<T>(ref: {
      current: T | null;
    } | ((inst: T | null) => unknown) | null | void, create: () => T, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useImperativeHandle";
      warnInvalidHookAccess();
      mountHookTypesDev();
      return mountImperativeHandle(ref, create, deps);
    },
    useInsertionEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useInsertionEffect";
      warnInvalidHookAccess();
      mountHookTypesDev();
      return mountInsertionEffect(create, deps);
    },
    useLayoutEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useLayoutEffect";
      warnInvalidHookAccess();
      mountHookTypesDev();
      return mountLayoutEffect(create, deps);
    },
    useMemo<T>(create: () => T, deps: Array<unknown> | void | null): T {
      currentHookNameInDev = "useMemo";
      warnInvalidHookAccess();
      mountHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnMountInDEV;
      try {
        return mountMemo(create, deps);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useReducer<S, I, A>(reducer: (arg0: S, arg1: A) => S, initialArg: I, init?: (arg0: I) => S): [S, Dispatch<A>] {
      currentHookNameInDev = "useReducer";
      warnInvalidHookAccess();
      mountHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnMountInDEV;
      try {
        return mountReducer(reducer, initialArg, init);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useRef<T>(initialValue: T): {
      current: T;
    } {
      currentHookNameInDev = "useRef";
      warnInvalidHookAccess();
      mountHookTypesDev();
      return mountRef(initialValue);
    },
    useState<S>(initialState: (() => S) | S): [S, Dispatch<BasicStateAction<S>>] {
      currentHookNameInDev = "useState";
      warnInvalidHookAccess();
      mountHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnMountInDEV;
      try {
        return mountState(initialState);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useDebugValue<T>(value: T, formatterFn: ((value: T) => unknown) | null | undefined): void {
      currentHookNameInDev = "useDebugValue";
      warnInvalidHookAccess();
      mountHookTypesDev();
      return mountDebugValue(value, formatterFn);
    },
    useDeferredValue<T>(value: T, initialValue?: T): T {
      currentHookNameInDev = "useDeferredValue";
      warnInvalidHookAccess();
      mountHookTypesDev();
      return mountDeferredValue(value, initialValue);
    },
    useTransition(): [boolean, (arg0: () => void) => void] {
      currentHookNameInDev = "useTransition";
      warnInvalidHookAccess();
      mountHookTypesDev();
      return mountTransition();
    },
    useSyncExternalStore<T>(subscribe: (arg0: () => void) => () => void, getSnapshot: () => T, getServerSnapshot?: () => T): T {
      currentHookNameInDev = "useSyncExternalStore";
      warnInvalidHookAccess();
      mountHookTypesDev();
      return mountSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    },
    useId(): string {
      currentHookNameInDev = "useId";
      warnInvalidHookAccess();
      mountHookTypesDev();
      return mountId();
    },
    useFormState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
      currentHookNameInDev = "useFormState";
      warnInvalidHookAccess();
      mountHookTypesDev();
      return mountActionState(action, initialState, permalink);
    },
    useActionState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
      currentHookNameInDev = "useActionState";
      warnInvalidHookAccess();
      mountHookTypesDev();
      return mountActionState(action, initialState, permalink);
    },
    useOptimistic<S, A>(passthrough: S, reducer: ((arg0: S, arg1: A) => S) | null | undefined): [S, (arg0: A) => void] {
      currentHookNameInDev = "useOptimistic";
      warnInvalidHookAccess();
      mountHookTypesDev();
      return mountOptimistic(passthrough, reducer);
    },
    useMemoCache(size: number): Array<any> {
      warnInvalidHookAccess();
      return useMemoCache(size);
    },
    useHostTransitionStatus,
    useEffectEvent<Args, Return, F extends () => Return>(callback: F): F {
      currentHookNameInDev = "useEffectEvent";
      warnInvalidHookAccess();
      mountHookTypesDev();
      return mountEvent(callback);
    }
  };
  InvalidNestedHooksDispatcherOnUpdateInDEV = {
    readContext<T>(context: ReactContext<T>): T {
      warnInvalidContextAccess();
      return readContext(context);
    },
    use<T>(usable: Usable<T>): T {
      warnInvalidHookAccess();
      return use(usable);
    },
    useCallback<T>(callback: T, deps: Array<unknown> | void | null): T {
      currentHookNameInDev = "useCallback";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateCallback(callback, deps);
    },
    useContext<T>(context: ReactContext<T>): T {
      currentHookNameInDev = "useContext";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return readContext(context);
    },
    useEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useEffect";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateEffect(create, deps);
    },
    useImperativeHandle<T>(ref: {
      current: T | null;
    } | ((inst: T | null) => unknown) | null | void, create: () => T, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useImperativeHandle";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateImperativeHandle(ref, create, deps);
    },
    useInsertionEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useInsertionEffect";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateInsertionEffect(create, deps);
    },
    useLayoutEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useLayoutEffect";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateLayoutEffect(create, deps);
    },
    useMemo<T>(create: () => T, deps: Array<unknown> | void | null): T {
      currentHookNameInDev = "useMemo";
      warnInvalidHookAccess();
      updateHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnUpdateInDEV;
      try {
        return updateMemo(create, deps);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useReducer<S, I, A>(reducer: (arg0: S, arg1: A) => S, initialArg: I, init?: (arg0: I) => S): [S, Dispatch<A>] {
      currentHookNameInDev = "useReducer";
      warnInvalidHookAccess();
      updateHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnUpdateInDEV;
      try {
        return updateReducer(reducer, initialArg, init);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useRef<T>(initialValue: T): {
      current: T;
    } {
      currentHookNameInDev = "useRef";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateRef(initialValue);
    },
    useState<S>(initialState: (() => S) | S): [S, Dispatch<BasicStateAction<S>>] {
      currentHookNameInDev = "useState";
      warnInvalidHookAccess();
      updateHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnUpdateInDEV;
      try {
        return updateState(initialState);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useDebugValue<T>(value: T, formatterFn: ((value: T) => unknown) | null | undefined): void {
      currentHookNameInDev = "useDebugValue";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return mountDebugValue(value, formatterFn);
    },
    useDeferredValue<T>(value: T, initialValue?: T): T {
      currentHookNameInDev = "useDeferredValue";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateDeferredValue(value, initialValue);
    },
    useTransition(): [boolean, (arg0: () => void) => void] {
      currentHookNameInDev = "useTransition";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateTransition();
    },
    useSyncExternalStore<T>(subscribe: (arg0: () => void) => () => void, getSnapshot: () => T, getServerSnapshot?: () => T): T {
      currentHookNameInDev = "useSyncExternalStore";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    },
    useId(): string {
      currentHookNameInDev = "useId";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateId();
    },
    useFormState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
      currentHookNameInDev = "useFormState";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateActionState(action, initialState, permalink);
    },
    useActionState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
      currentHookNameInDev = "useActionState";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateActionState(action, initialState, permalink);
    },
    useOptimistic<S, A>(passthrough: S, reducer: ((arg0: S, arg1: A) => S) | null | undefined): [S, (arg0: A) => void] {
      currentHookNameInDev = "useOptimistic";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateOptimistic(passthrough, reducer);
    },
    useMemoCache(size: number): Array<any> {
      warnInvalidHookAccess();
      return useMemoCache(size);
    },
    useHostTransitionStatus,
    useEffectEvent<Args, Return, F extends () => Return>(callback: F): F {
      currentHookNameInDev = "useEffectEvent";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateEvent(callback);
    }
  };
  InvalidNestedHooksDispatcherOnRerenderInDEV = {
    readContext<T>(context: ReactContext<T>): T {
      warnInvalidContextAccess();
      return readContext(context);
    },
    use<T>(usable: Usable<T>): T {
      warnInvalidHookAccess();
      return use(usable);
    },
    useCallback<T>(callback: T, deps: Array<unknown> | void | null): T {
      currentHookNameInDev = "useCallback";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateCallback(callback, deps);
    },
    useContext<T>(context: ReactContext<T>): T {
      currentHookNameInDev = "useContext";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return readContext(context);
    },
    useEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useEffect";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateEffect(create, deps);
    },
    useImperativeHandle<T>(ref: {
      current: T | null;
    } | ((inst: T | null) => unknown) | null | void, create: () => T, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useImperativeHandle";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateImperativeHandle(ref, create, deps);
    },
    useInsertionEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useInsertionEffect";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateInsertionEffect(create, deps);
    },
    useLayoutEffect(create: () => (() => void) | void, deps: Array<unknown> | void | null): void {
      currentHookNameInDev = "useLayoutEffect";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateLayoutEffect(create, deps);
    },
    useMemo<T>(create: () => T, deps: Array<unknown> | void | null): T {
      currentHookNameInDev = "useMemo";
      warnInvalidHookAccess();
      updateHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnUpdateInDEV;
      try {
        return updateMemo(create, deps);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useReducer<S, I, A>(reducer: (arg0: S, arg1: A) => S, initialArg: I, init?: (arg0: I) => S): [S, Dispatch<A>] {
      currentHookNameInDev = "useReducer";
      warnInvalidHookAccess();
      updateHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnUpdateInDEV;
      try {
        return rerenderReducer(reducer, initialArg, init);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useRef<T>(initialValue: T): {
      current: T;
    } {
      currentHookNameInDev = "useRef";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateRef(initialValue);
    },
    useState<S>(initialState: (() => S) | S): [S, Dispatch<BasicStateAction<S>>] {
      currentHookNameInDev = "useState";
      warnInvalidHookAccess();
      updateHookTypesDev();
      const prevDispatcher = ReactSharedInternals.H;
      ReactSharedInternals.H = InvalidNestedHooksDispatcherOnUpdateInDEV;
      try {
        return rerenderState(initialState);
      } finally {
        ReactSharedInternals.H = prevDispatcher;
      }
    },
    useDebugValue<T>(value: T, formatterFn: ((value: T) => unknown) | null | undefined): void {
      currentHookNameInDev = "useDebugValue";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return mountDebugValue(value, formatterFn);
    },
    useDeferredValue<T>(value: T, initialValue?: T): T {
      currentHookNameInDev = "useDeferredValue";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return rerenderDeferredValue(value, initialValue);
    },
    useTransition(): [boolean, (arg0: () => void) => void] {
      currentHookNameInDev = "useTransition";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return rerenderTransition();
    },
    useSyncExternalStore<T>(subscribe: (arg0: () => void) => () => void, getSnapshot: () => T, getServerSnapshot?: () => T): T {
      currentHookNameInDev = "useSyncExternalStore";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    },
    useId(): string {
      currentHookNameInDev = "useId";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateId();
    },
    useFormState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
      currentHookNameInDev = "useFormState";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return rerenderActionState(action, initialState, permalink);
    },
    useActionState<S, P>(action: (arg0: Awaited<S>, arg1: P) => S, initialState: Awaited<S>, permalink: string | undefined): [Awaited<S>, (arg0: P) => void, boolean] {
      currentHookNameInDev = "useActionState";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return rerenderActionState(action, initialState, permalink);
    },
    useOptimistic<S, A>(passthrough: S, reducer: ((arg0: S, arg1: A) => S) | null | undefined): [S, (arg0: A) => void] {
      currentHookNameInDev = "useOptimistic";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return rerenderOptimistic(passthrough, reducer);
    },
    useMemoCache(size: number): Array<any> {
      warnInvalidHookAccess();
      return useMemoCache(size);
    },
    useHostTransitionStatus,
    useEffectEvent<Args, Return, F extends () => Return>(callback: F): F {
      currentHookNameInDev = "useEffectEvent";
      warnInvalidHookAccess();
      updateHookTypesDev();
      return updateEvent(callback);
    }
  };
}