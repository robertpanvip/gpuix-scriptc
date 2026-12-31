import type { Fiber } from "./ReactInternalTypes";
import type { Lanes } from "./ReactFiberLane";
import type { UpdateQueue } from "./ReactFiberClassUpdateQueue";
import { LayoutStatic, Update, Snapshot, MountLayoutDev } from "./ReactFiberFlags";
import { disableLegacyContext, enableSchedulingProfiler } from "shared/ReactFeatureFlags";
import ReactStrictModeWarnings from "./ReactStrictModeWarnings";
import { get as getInstance, set as setInstance } from "shared/ReactInstanceMap";
import shallowEqual from "shared/shallowEqual";
import getComponentNameFromFiber from "react-reconciler/src/getComponentNameFromFiber";
import getComponentNameFromType from "shared/getComponentNameFromType";
import assign from "shared/assign";
import isArray from "shared/isArray";
import { REACT_CONTEXT_TYPE, REACT_CONSUMER_TYPE } from "shared/ReactSymbols";
import { NoMode, StrictLegacyMode, StrictEffectsMode } from "./ReactTypeOfMode";
import { enqueueUpdate, entangleTransitions, processUpdateQueue, checkHasForceUpdateAfterProcessing, resetHasForceUpdateBeforeProcessing, createUpdate, ReplaceState, ForceUpdate, initializeUpdateQueue, cloneUpdateQueue, suspendIfUpdateReadFromEntangledAsyncAction } from "./ReactFiberClassUpdateQueue";
import { NoLanes } from "./ReactFiberLane";
import { cacheContext, getMaskedContext, getUnmaskedContext, hasContextChanged, emptyContextObject } from "./ReactFiberLegacyContext";
import { readContext, checkIfContextChanged } from "./ReactFiberNewContext";
import { requestUpdateLane, scheduleUpdateOnFiber } from "./ReactFiberWorkLoop";
import { markForceUpdateScheduled, markStateUpdateScheduled, setIsStrictModeForDevtools } from "./ReactFiberDevToolsHook";
import { startUpdateTimerByLane } from "./ReactProfilerTimer";
const fakeInternalInstance = {};
let didWarnAboutStateAssignmentForComponent;
let didWarnAboutUninitializedState;
let didWarnAboutGetSnapshotBeforeUpdateWithoutDidUpdate;
let didWarnAboutLegacyLifecyclesAndDerivedState;
let didWarnAboutUndefinedDerivedState;
let didWarnAboutDirectlyAssigningPropsToState;
let didWarnAboutContextTypeAndContextTypes;
let didWarnAboutContextTypes;
let didWarnAboutChildContextTypes;
let didWarnAboutInvalidateContextType;
let didWarnOnInvalidCallback;

function warnOnInvalidCallback(callback: unknown) {
  
}
function warnOnUndefinedDerivedState(type: unknown, partialState: unknown) {
  
}
function applyDerivedStateFromProps(workInProgress: Fiber, ctor: unknown, getDerivedStateFromProps: (props: unknown, state: unknown) => unknown, nextProps: unknown) {
  const prevState = workInProgress.memoizedState;
  let partialState = getDerivedStateFromProps(nextProps, prevState);
  
  const memoizedState = partialState === null || partialState === undefined ? prevState : assign({}, (prevState as object | null | undefined), partialState);
  workInProgress.memoizedState = memoizedState;
  if (workInProgress.lanes === NoLanes) {
    const updateQueue: UpdateQueue<unknown> = workInProgress.updateQueue as UpdateQueue<unknown>;
    updateQueue.baseState = memoizedState;
  }
}
const classComponentUpdater = {
  enqueueSetState(inst: unknown, payload: unknown, callback: unknown) {
    const fiber = getInstance((inst as { _reactInternals?: unknown; }));
    const lane = requestUpdateLane((fiber as Fiber));
    const update = createUpdate(lane);
    update.payload = payload;
    if (callback !== undefined && callback !== null) {
      
      update.callback = callback as () => unknown;
    }
    const root = enqueueUpdate((fiber as Fiber), update, lane);
    if (root !== null) {
      startUpdateTimerByLane(lane, "this.setState()", (fiber as Fiber | null));
      scheduleUpdateOnFiber(root, (fiber as Fiber), lane);
      entangleTransitions(root, (fiber as Fiber), lane);
    }
    if (enableSchedulingProfiler) {
      markStateUpdateScheduled((fiber as Fiber), lane);
    }
  },
  enqueueReplaceState(inst: unknown, payload: unknown, callback: null) {
    const fiber = getInstance((inst as { _reactInternals?: unknown; }));
    const lane = requestUpdateLane((fiber as Fiber));
    const update = createUpdate(lane);
    update.tag = ReplaceState;
    update.payload = payload;
    if (callback !== undefined && callback !== null) {
      
      update.callback = callback as () => unknown;
    }
    const root = enqueueUpdate((fiber as Fiber), update, lane);
    if (root !== null) {
      startUpdateTimerByLane(lane, "this.replaceState()", (fiber as Fiber | null));
      scheduleUpdateOnFiber(root, (fiber as Fiber), lane);
      entangleTransitions(root, (fiber as Fiber), lane);
    }
    if (enableSchedulingProfiler) {
      markStateUpdateScheduled((fiber as Fiber), lane);
    }
  },
  enqueueForceUpdate(inst: unknown, callback: unknown) {
    const fiber = getInstance((inst as { _reactInternals?: unknown; }));
    const lane = requestUpdateLane((fiber as Fiber));
    const update = createUpdate(lane);
    update.tag = ForceUpdate;
    if (callback !== undefined && callback !== null) {
      
      update.callback = callback as () => unknown;
    }
    const root = enqueueUpdate((fiber as Fiber), update, lane);
    if (root !== null) {
      startUpdateTimerByLane(lane, "this.forceUpdate()", (fiber as Fiber | null));
      scheduleUpdateOnFiber(root, (fiber as Fiber), lane);
      entangleTransitions(root, (fiber as Fiber), lane);
    }
    if (enableSchedulingProfiler) {
      markForceUpdateScheduled((fiber as Fiber), lane);
    }
  }
};
function checkShouldComponentUpdate(workInProgress: Fiber, ctor: unknown, oldProps: unknown, newProps: unknown, oldState: unknown, newState: unknown, nextContext: unknown) {
  const instance = workInProgress.stateNode;
  if (typeof (instance as DynamicValue).shouldComponentUpdate === "function") {
    let shouldUpdate = (instance as { shouldComponentUpdate: (...args: Array<unknown>) => unknown }).shouldComponentUpdate(newProps, newState, nextContext);
    
    return shouldUpdate;
  }
  if ((ctor as DynamicValue).prototype && (ctor as { prototype: { isPureReactComponent?: boolean } }).prototype.isPureReactComponent) {
    return !shallowEqual(oldProps, newProps) || !shallowEqual(oldState, newState);
  }
  return true;
}
function checkClassInstance(workInProgress: Fiber, ctor: unknown, newProps: unknown) {
  const instance = workInProgress.stateNode;
  
}
function constructClassInstance(workInProgress: Fiber, ctor: unknown, props: unknown): unknown {
  let isLegacyContextConsumer = false;
  let unmaskedContext = emptyContextObject;
  let context = emptyContextObject;
  const contextType = (ctor as Record<string | symbol, unknown>).contextType;
  
  if (typeof contextType === "object" && contextType !== null) {
    context = readContext(contextType as ReactContext<{}>);
  } else if (!disableLegacyContext) {
    unmaskedContext = getUnmaskedContext(workInProgress, (ctor as Function), true);
    const contextTypes = (ctor as Record<string | symbol, unknown>).contextTypes;
    isLegacyContextConsumer = contextTypes !== null && contextTypes !== undefined;
    context = isLegacyContextConsumer ? getMaskedContext(workInProgress, unmaskedContext) : emptyContextObject;
  }
  let instance = new (ctor as new (...args: Array<unknown>) => { state: unknown; updater: unknown })(props, context);
  
  const state = workInProgress.memoizedState = instance.state !== null && instance.state !== undefined ? instance.state : null;
  instance.updater = classComponentUpdater;
  workInProgress.stateNode = instance;
  setInstance(instance as { _reactInternals?: unknown }, workInProgress);
  
  
  if (isLegacyContextConsumer) {
    cacheContext(workInProgress, unmaskedContext, context);
  }
  return instance;
}
function callComponentWillMount(workInProgress: Fiber, instance: unknown) {
  const oldState = (instance as DynamicValue).state;
  if (typeof (instance as DynamicValue).componentWillMount === "function") {
    (instance as { componentWillMount: () => unknown }).componentWillMount();
  }
  if (typeof (instance as DynamicValue).UNSAFE_componentWillMount === "function") {
    (instance as { UNSAFE_componentWillMount: (...args: Array<unknown>) => unknown }).UNSAFE_componentWillMount();
  }
  if (oldState !== (instance as { state: unknown }).state) {
    
    (classComponentUpdater as unknown as { enqueueReplaceState: (i: unknown, s: unknown, c: unknown) => void }).enqueueReplaceState(instance, (instance as { state: unknown }).state, null);
  }
}
function callComponentWillReceiveProps(workInProgress: Fiber, instance: unknown, newProps: unknown, nextContext: unknown) {
  const oldState = (instance as DynamicValue).state;
  if (typeof (instance as DynamicValue).componentWillReceiveProps === "function") {
    (instance as { componentWillReceiveProps: (...args: Array<unknown>) => unknown }).componentWillReceiveProps(newProps, nextContext);
  }
  if (typeof (instance as DynamicValue).UNSAFE_componentWillReceiveProps === "function") {
    (instance as { UNSAFE_componentWillReceiveProps: (...args: Array<unknown>) => unknown }).UNSAFE_componentWillReceiveProps(newProps, nextContext);
  }
  if ((instance as { state: unknown }).state !== oldState) {
    
    (classComponentUpdater as unknown as { enqueueReplaceState: (i: unknown, s: unknown, c: unknown) => void }).enqueueReplaceState(instance, (instance as { state: unknown }).state, null);
  }
}
function mountClassInstance(workInProgress: Fiber, ctor: unknown, newProps: unknown, renderLanes: Lanes): void {
  
  const instance = workInProgress.stateNode;
  (instance as Record<string | symbol, unknown>).props = newProps;
  (instance as { state: unknown }).state = workInProgress.memoizedState;
  (instance as Record<string | symbol, unknown>).refs = {};
  initializeUpdateQueue(workInProgress);
  const contextType = (ctor as Record<string | symbol, unknown>).contextType;
  if (typeof contextType === "object" && contextType !== null) {
    (instance as Record<string | symbol, unknown>).context = readContext((contextType as ReactContext<unknown>));
  } else if (disableLegacyContext) {
    (instance as Record<string | symbol, unknown>).context = emptyContextObject;
  } else {
    const unmaskedContext = getUnmaskedContext(workInProgress, (ctor as Function), true);
    (instance as Record<string | symbol, unknown>).context = getMaskedContext(workInProgress, unmaskedContext);
  }
  
  (instance as { state: unknown }).state = workInProgress.memoizedState;
  const getDerivedStateFromProps = (ctor as Record<string | symbol, unknown>).getDerivedStateFromProps;
  if (typeof getDerivedStateFromProps === "function") {
    applyDerivedStateFromProps(workInProgress, ctor, (getDerivedStateFromProps as (props: unknown, state: unknown) => unknown), newProps);
    (instance as { state: unknown }).state = workInProgress.memoizedState;
  }
  if (typeof (ctor as Record<string | symbol, unknown>).getDerivedStateFromProps !== "function" && typeof (instance as Record<string | symbol, unknown>).getSnapshotBeforeUpdate !== "function" && (typeof (instance as Record<string | symbol, unknown>).UNSAFE_componentWillMount === "function" || typeof (instance as Record<string | symbol, unknown>).componentWillMount === "function")) {
    callComponentWillMount(workInProgress, instance);
    processUpdateQueue(workInProgress, newProps, instance, renderLanes);
    suspendIfUpdateReadFromEntangledAsyncAction();
    (instance as { state: unknown }).state = workInProgress.memoizedState;
  }
  if (typeof (instance as Record<string | symbol, unknown>).componentDidMount === "function") {
    workInProgress.flags |= Update | LayoutStatic;
  }
  
}
function resumeMountClassInstance(workInProgress: Fiber, ctor: unknown, newProps: unknown, renderLanes: Lanes): boolean {
  const instance = workInProgress.stateNode;
  const unresolvedOldProps = workInProgress.memoizedProps;
  const oldProps = resolveClassComponentProps(ctor, (unresolvedOldProps as Object));
  (instance as Record<string | symbol, unknown>).props = oldProps;
  const oldContext = (instance as Record<string | symbol, unknown>).context;
  const contextType = (ctor as Record<string | symbol, unknown>).contextType;
  let nextContext = emptyContextObject;
  if (typeof contextType === "object" && contextType !== null) {
    nextContext = readContext((contextType as ReactContext<{}>));
  } else if (!disableLegacyContext) {
    const nextLegacyUnmaskedContext = getUnmaskedContext(workInProgress, (ctor as Function), true);
    nextContext = getMaskedContext(workInProgress, nextLegacyUnmaskedContext);
  }
  const getDerivedStateFromProps = (ctor as Record<string | symbol, unknown>).getDerivedStateFromProps;
  const hasNewLifecycles = typeof getDerivedStateFromProps === "function" || typeof (instance as Record<string | symbol, unknown>).getSnapshotBeforeUpdate === "function";
  const unresolvedNewProps = workInProgress.pendingProps;
  const didReceiveNewProps = unresolvedNewProps !== unresolvedOldProps;
  if (!hasNewLifecycles && (typeof (instance as Record<string | symbol, unknown>).UNSAFE_componentWillReceiveProps === "function" || typeof (instance as Record<string | symbol, unknown>).componentWillReceiveProps === "function")) {
    if (didReceiveNewProps || oldContext !== nextContext) {
      callComponentWillReceiveProps(workInProgress, instance, newProps, nextContext);
    }
  }
  resetHasForceUpdateBeforeProcessing();
  const oldState = workInProgress.memoizedState;
  let newState = (instance as { state: unknown }).state = oldState;
  processUpdateQueue(workInProgress, newProps, instance, renderLanes);
  suspendIfUpdateReadFromEntangledAsyncAction();
  newState = workInProgress.memoizedState;
  if (!didReceiveNewProps && oldState === newState && !hasContextChanged() && !checkHasForceUpdateAfterProcessing()) {
    if (typeof (instance as Record<string | symbol, unknown>).componentDidMount === "function") {
      workInProgress.flags |= Update | LayoutStatic;
    }
    
    return false;
  }
  if (typeof getDerivedStateFromProps === "function") {
    applyDerivedStateFromProps(workInProgress, ctor, (getDerivedStateFromProps as (props: unknown, state: unknown) => unknown), newProps);
    newState = workInProgress.memoizedState;
  }
  const shouldUpdate = checkHasForceUpdateAfterProcessing() || checkShouldComponentUpdate(workInProgress, ctor, oldProps, newProps, oldState, newState, nextContext);
  if (shouldUpdate) {
    if (!hasNewLifecycles && (typeof (instance as Record<string | symbol, unknown>).UNSAFE_componentWillMount === "function" || typeof (instance as Record<string | symbol, unknown>).componentWillMount === "function")) {
      if (typeof (instance as DynamicValue).componentWillMount === "function") {
        (instance as { componentWillMount: (...args: Array<unknown>) => unknown }).componentWillMount();
      }
      if (typeof (instance as DynamicValue).UNSAFE_componentWillMount === "function") {
        (instance as { UNSAFE_componentWillMount: (...args: Array<unknown>) => unknown }).UNSAFE_componentWillMount();
      }
    }
    if (typeof (instance as Record<string | symbol, unknown>).componentDidMount === "function") {
      workInProgress.flags |= Update | LayoutStatic;
    }
    
  } else {
    if (typeof (instance as Record<string | symbol, unknown>).componentDidMount === "function") {
      workInProgress.flags |= Update | LayoutStatic;
    }
    
    workInProgress.memoizedProps = newProps;
    workInProgress.memoizedState = newState;
  }
  (instance as Record<string | symbol, unknown>).props = newProps;
  (instance as { state: unknown }).state = newState;
  (instance as Record<string | symbol, unknown>).context = nextContext;
  return (shouldUpdate as boolean);
}
function updateClassInstance(current: Fiber, workInProgress: Fiber, ctor: unknown, newProps: unknown, renderLanes: Lanes): boolean {
  const instance = workInProgress.stateNode;
  cloneUpdateQueue(current, workInProgress);
  const unresolvedOldProps = workInProgress.memoizedProps;
  const oldProps = resolveClassComponentProps(ctor, (unresolvedOldProps as Object));
  (instance as Record<string | symbol, unknown>).props = oldProps;
  const unresolvedNewProps = workInProgress.pendingProps;
  const oldContext = (instance as Record<string | symbol, unknown>).context;
  const contextType = (ctor as Record<string | symbol, unknown>).contextType;
  let nextContext = emptyContextObject;
  if (typeof contextType === "object" && contextType !== null) {
    nextContext = readContext((contextType as ReactContext<{}>));
  } else if (!disableLegacyContext) {
    const nextUnmaskedContext = getUnmaskedContext(workInProgress, (ctor as Function), true);
    nextContext = getMaskedContext(workInProgress, nextUnmaskedContext);
  }
  const getDerivedStateFromProps = (ctor as Record<string | symbol, unknown>).getDerivedStateFromProps;
  const hasNewLifecycles = typeof getDerivedStateFromProps === "function" || typeof (instance as Record<string | symbol, unknown>).getSnapshotBeforeUpdate === "function";
  if (!hasNewLifecycles && (typeof (instance as Record<string | symbol, unknown>).UNSAFE_componentWillReceiveProps === "function" || typeof (instance as Record<string | symbol, unknown>).componentWillReceiveProps === "function")) {
    if (unresolvedOldProps !== unresolvedNewProps || oldContext !== nextContext) {
      callComponentWillReceiveProps(workInProgress, instance, newProps, nextContext);
    }
  }
  resetHasForceUpdateBeforeProcessing();
  const oldState = workInProgress.memoizedState;
  let newState = (instance as { state: unknown }).state = oldState;
  processUpdateQueue(workInProgress, newProps, instance, renderLanes);
  suspendIfUpdateReadFromEntangledAsyncAction();
  newState = workInProgress.memoizedState;
  if (unresolvedOldProps === unresolvedNewProps && oldState === newState && !hasContextChanged() && !checkHasForceUpdateAfterProcessing() && !(current !== null && current.dependencies !== null && checkIfContextChanged(current.dependencies))) {
    if (typeof (instance as Record<string | symbol, unknown>).componentDidUpdate === "function") {
      if (unresolvedOldProps !== current.memoizedProps || oldState !== current.memoizedState) {
        workInProgress.flags |= Update;
      }
    }
    if (typeof (instance as Record<string | symbol, unknown>).getSnapshotBeforeUpdate === "function") {
      if (unresolvedOldProps !== current.memoizedProps || oldState !== current.memoizedState) {
        workInProgress.flags |= Snapshot;
      }
    }
    return false;
  }
  if (typeof getDerivedStateFromProps === "function") {
    applyDerivedStateFromProps(workInProgress, ctor, (getDerivedStateFromProps as (props: unknown, state: unknown) => unknown), newProps);
    newState = workInProgress.memoizedState;
  }
  const shouldUpdate = checkHasForceUpdateAfterProcessing() || checkShouldComponentUpdate(workInProgress, ctor, oldProps, newProps, oldState, newState, nextContext) || current !== null && current.dependencies !== null && checkIfContextChanged(current.dependencies);
  if (shouldUpdate) {
    if (!hasNewLifecycles && (typeof (instance as Record<string | symbol, unknown>).UNSAFE_componentWillUpdate === "function" || typeof (instance as Record<string | symbol, unknown>).componentWillUpdate === "function")) {
      if (typeof (instance as DynamicValue).componentWillUpdate === "function") {
        (instance as { componentWillUpdate: (...args: Array<unknown>) => unknown }).componentWillUpdate(newProps, newState, nextContext);
      }
      if (typeof (instance as DynamicValue).UNSAFE_componentWillUpdate === "function") {
        (instance as { UNSAFE_componentWillUpdate: (...args: Array<unknown>) => unknown }).UNSAFE_componentWillUpdate(newProps, newState, nextContext);
      }
    }
    if (typeof (instance as Record<string | symbol, unknown>).componentDidUpdate === "function") {
      workInProgress.flags |= Update;
    }
    if (typeof (instance as Record<string | symbol, unknown>).getSnapshotBeforeUpdate === "function") {
      workInProgress.flags |= Snapshot;
    }
  } else {
    if (typeof (instance as Record<string | symbol, unknown>).componentDidUpdate === "function") {
      if (unresolvedOldProps !== current.memoizedProps || oldState !== current.memoizedState) {
        workInProgress.flags |= Update;
      }
    }
    if (typeof (instance as Record<string | symbol, unknown>).getSnapshotBeforeUpdate === "function") {
      if (unresolvedOldProps !== current.memoizedProps || oldState !== current.memoizedState) {
        workInProgress.flags |= Snapshot;
      }
    }
    workInProgress.memoizedProps = newProps;
    workInProgress.memoizedState = newState;
  }
  (instance as Record<string | symbol, unknown>).props = newProps;
  (instance as { state: unknown }).state = newState;
  (instance as Record<string | symbol, unknown>).context = nextContext;
  return (shouldUpdate as boolean);
}
export function resolveClassComponentProps(Component: unknown, baseProps: Object): Object {
  let newProps = baseProps;
  if ("ref" in baseProps) {
    newProps = {} as Object;
    for (const propName in baseProps) {
      if (propName !== "ref") {
        (newProps as Record<string | symbol, unknown>)[propName] = (baseProps as Record<string | symbol, unknown>)[propName];
      }
    }
  }
  const defaultProps = (Component as Record<string | symbol, unknown>).defaultProps;
  if (defaultProps) {
    if (newProps === baseProps) {
      newProps = assign({}, newProps);
    }
    for (const propName in defaultProps) {
      if ((newProps as Record<string | symbol, unknown>)[propName] === undefined) {
        (newProps as Record<string | symbol, unknown>)[propName] = (defaultProps as Record<string | symbol, unknown>)[propName];
      }
    }
  }
  return newProps;
}
export { constructClassInstance, mountClassInstance, resumeMountClassInstance, updateClassInstance };