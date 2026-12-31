// @ts-nocheck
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
  
  const memoizedState = partialState === null || partialState === undefined ? prevState : assign({}, prevState, partialState);
  workInProgress.memoizedState = memoizedState;
  if (workInProgress.lanes === NoLanes) {
    const updateQueue: UpdateQueue<unknown> = workInProgress.updateQueue as unknown;
    updateQueue.baseState = memoizedState;
  }
}
const classComponentUpdater = {
  enqueueSetState(inst: unknown, payload: unknown, callback) {
    const fiber = getInstance(inst);
    const lane = requestUpdateLane(fiber);
    const update = createUpdate(lane);
    update.payload = payload;
    if (callback !== undefined && callback !== null) {
      
      update.callback = callback;
    }
    const root = enqueueUpdate(fiber, update, lane);
    if (root !== null) {
      startUpdateTimerByLane(lane, "this.setState()", fiber);
      scheduleUpdateOnFiber(root, fiber, lane);
      entangleTransitions(root, fiber, lane);
    }
    if (enableSchedulingProfiler) {
      markStateUpdateScheduled(fiber, lane);
    }
  },
  enqueueReplaceState(inst: unknown, payload: unknown, callback: null) {
    const fiber = getInstance(inst);
    const lane = requestUpdateLane(fiber);
    const update = createUpdate(lane);
    update.tag = ReplaceState;
    update.payload = payload;
    if (callback !== undefined && callback !== null) {
      
      update.callback = callback;
    }
    const root = enqueueUpdate(fiber, update, lane);
    if (root !== null) {
      startUpdateTimerByLane(lane, "this.replaceState()", fiber);
      scheduleUpdateOnFiber(root, fiber, lane);
      entangleTransitions(root, fiber, lane);
    }
    if (enableSchedulingProfiler) {
      markStateUpdateScheduled(fiber, lane);
    }
  },
  enqueueForceUpdate(inst: unknown, callback) {
    const fiber = getInstance(inst);
    const lane = requestUpdateLane(fiber);
    const update = createUpdate(lane);
    update.tag = ForceUpdate;
    if (callback !== undefined && callback !== null) {
      
      update.callback = callback;
    }
    const root = enqueueUpdate(fiber, update, lane);
    if (root !== null) {
      startUpdateTimerByLane(lane, "this.forceUpdate()", fiber);
      scheduleUpdateOnFiber(root, fiber, lane);
      entangleTransitions(root, fiber, lane);
    }
    if (enableSchedulingProfiler) {
      markForceUpdateScheduled(fiber, lane);
    }
  }
};
function checkShouldComponentUpdate(workInProgress: Fiber, ctor: unknown, oldProps: unknown, newProps: unknown, oldState: unknown, newState: unknown, nextContext: unknown) {
  const instance = workInProgress.stateNode;
  if (typeof instance.shouldComponentUpdate === "function") {
    let shouldUpdate = instance.shouldComponentUpdate(newProps, newState, nextContext);
    
    return shouldUpdate;
  }
  if (ctor.prototype && ctor.prototype.isPureReactComponent) {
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
  const contextType = ctor.contextType;
  
  if (typeof contextType === "object" && contextType !== null) {
    context = readContext(contextType as unknown);
  } else if (!disableLegacyContext) {
    unmaskedContext = getUnmaskedContext(workInProgress, ctor, true);
    const contextTypes = ctor.contextTypes;
    isLegacyContextConsumer = contextTypes !== null && contextTypes !== undefined;
    context = isLegacyContextConsumer ? getMaskedContext(workInProgress, unmaskedContext) : emptyContextObject;
  }
  let instance = new ctor(props, context);
  
  const state = workInProgress.memoizedState = instance.state !== null && instance.state !== undefined ? instance.state : null;
  instance.updater = classComponentUpdater;
  workInProgress.stateNode = instance;
  setInstance(instance, workInProgress);
  
  
  if (isLegacyContextConsumer) {
    cacheContext(workInProgress, unmaskedContext, context);
  }
  return instance;
}
function callComponentWillMount(workInProgress: Fiber, instance: unknown) {
  const oldState = instance.state;
  if (typeof instance.componentWillMount === "function") {
    instance.componentWillMount();
  }
  if (typeof instance.UNSAFE_componentWillMount === "function") {
    instance.UNSAFE_componentWillMount();
  }
  if (oldState !== instance.state) {
    
    classComponentUpdater.enqueueReplaceState(instance, instance.state, null);
  }
}
function callComponentWillReceiveProps(workInProgress: Fiber, instance: unknown, newProps: unknown, nextContext: unknown) {
  const oldState = instance.state;
  if (typeof instance.componentWillReceiveProps === "function") {
    instance.componentWillReceiveProps(newProps, nextContext);
  }
  if (typeof instance.UNSAFE_componentWillReceiveProps === "function") {
    instance.UNSAFE_componentWillReceiveProps(newProps, nextContext);
  }
  if (instance.state !== oldState) {
    
    classComponentUpdater.enqueueReplaceState(instance, instance.state, null);
  }
}
function mountClassInstance(workInProgress: Fiber, ctor: unknown, newProps: unknown, renderLanes: Lanes): void {
  
  const instance = workInProgress.stateNode;
  instance.props = newProps;
  instance.state = workInProgress.memoizedState;
  instance.refs = {};
  initializeUpdateQueue(workInProgress);
  const contextType = ctor.contextType;
  if (typeof contextType === "object" && contextType !== null) {
    instance.context = readContext(contextType);
  } else if (disableLegacyContext) {
    instance.context = emptyContextObject;
  } else {
    const unmaskedContext = getUnmaskedContext(workInProgress, ctor, true);
    instance.context = getMaskedContext(workInProgress, unmaskedContext);
  }
  
  instance.state = workInProgress.memoizedState;
  const getDerivedStateFromProps = ctor.getDerivedStateFromProps;
  if (typeof getDerivedStateFromProps === "function") {
    applyDerivedStateFromProps(workInProgress, ctor, getDerivedStateFromProps, newProps);
    instance.state = workInProgress.memoizedState;
  }
  if (typeof ctor.getDerivedStateFromProps !== "function" && typeof instance.getSnapshotBeforeUpdate !== "function" && (typeof instance.UNSAFE_componentWillMount === "function" || typeof instance.componentWillMount === "function")) {
    callComponentWillMount(workInProgress, instance);
    processUpdateQueue(workInProgress, newProps, instance, renderLanes);
    suspendIfUpdateReadFromEntangledAsyncAction();
    instance.state = workInProgress.memoizedState;
  }
  if (typeof instance.componentDidMount === "function") {
    workInProgress.flags |= Update | LayoutStatic;
  }
  
}
function resumeMountClassInstance(workInProgress: Fiber, ctor: unknown, newProps: unknown, renderLanes: Lanes): boolean {
  const instance = workInProgress.stateNode;
  const unresolvedOldProps = workInProgress.memoizedProps;
  const oldProps = resolveClassComponentProps(ctor, unresolvedOldProps);
  instance.props = oldProps;
  const oldContext = instance.context;
  const contextType = ctor.contextType;
  let nextContext = emptyContextObject;
  if (typeof contextType === "object" && contextType !== null) {
    nextContext = readContext(contextType);
  } else if (!disableLegacyContext) {
    const nextLegacyUnmaskedContext = getUnmaskedContext(workInProgress, ctor, true);
    nextContext = getMaskedContext(workInProgress, nextLegacyUnmaskedContext);
  }
  const getDerivedStateFromProps = ctor.getDerivedStateFromProps;
  const hasNewLifecycles = typeof getDerivedStateFromProps === "function" || typeof instance.getSnapshotBeforeUpdate === "function";
  const unresolvedNewProps = workInProgress.pendingProps;
  const didReceiveNewProps = unresolvedNewProps !== unresolvedOldProps;
  if (!hasNewLifecycles && (typeof instance.UNSAFE_componentWillReceiveProps === "function" || typeof instance.componentWillReceiveProps === "function")) {
    if (didReceiveNewProps || oldContext !== nextContext) {
      callComponentWillReceiveProps(workInProgress, instance, newProps, nextContext);
    }
  }
  resetHasForceUpdateBeforeProcessing();
  const oldState = workInProgress.memoizedState;
  let newState = instance.state = oldState;
  processUpdateQueue(workInProgress, newProps, instance, renderLanes);
  suspendIfUpdateReadFromEntangledAsyncAction();
  newState = workInProgress.memoizedState;
  if (!didReceiveNewProps && oldState === newState && !hasContextChanged() && !checkHasForceUpdateAfterProcessing()) {
    if (typeof instance.componentDidMount === "function") {
      workInProgress.flags |= Update | LayoutStatic;
    }
    
    return false;
  }
  if (typeof getDerivedStateFromProps === "function") {
    applyDerivedStateFromProps(workInProgress, ctor, getDerivedStateFromProps, newProps);
    newState = workInProgress.memoizedState;
  }
  const shouldUpdate = checkHasForceUpdateAfterProcessing() || checkShouldComponentUpdate(workInProgress, ctor, oldProps, newProps, oldState, newState, nextContext);
  if (shouldUpdate) {
    if (!hasNewLifecycles && (typeof instance.UNSAFE_componentWillMount === "function" || typeof instance.componentWillMount === "function")) {
      if (typeof instance.componentWillMount === "function") {
        instance.componentWillMount();
      }
      if (typeof instance.UNSAFE_componentWillMount === "function") {
        instance.UNSAFE_componentWillMount();
      }
    }
    if (typeof instance.componentDidMount === "function") {
      workInProgress.flags |= Update | LayoutStatic;
    }
    
  } else {
    if (typeof instance.componentDidMount === "function") {
      workInProgress.flags |= Update | LayoutStatic;
    }
    
    workInProgress.memoizedProps = newProps;
    workInProgress.memoizedState = newState;
  }
  instance.props = newProps;
  instance.state = newState;
  instance.context = nextContext;
  return shouldUpdate;
}
function updateClassInstance(current: Fiber, workInProgress: Fiber, ctor: unknown, newProps: unknown, renderLanes: Lanes): boolean {
  const instance = workInProgress.stateNode;
  cloneUpdateQueue(current, workInProgress);
  const unresolvedOldProps = workInProgress.memoizedProps;
  const oldProps = resolveClassComponentProps(ctor, unresolvedOldProps);
  instance.props = oldProps;
  const unresolvedNewProps = workInProgress.pendingProps;
  const oldContext = instance.context;
  const contextType = ctor.contextType;
  let nextContext = emptyContextObject;
  if (typeof contextType === "object" && contextType !== null) {
    nextContext = readContext(contextType);
  } else if (!disableLegacyContext) {
    const nextUnmaskedContext = getUnmaskedContext(workInProgress, ctor, true);
    nextContext = getMaskedContext(workInProgress, nextUnmaskedContext);
  }
  const getDerivedStateFromProps = ctor.getDerivedStateFromProps;
  const hasNewLifecycles = typeof getDerivedStateFromProps === "function" || typeof instance.getSnapshotBeforeUpdate === "function";
  if (!hasNewLifecycles && (typeof instance.UNSAFE_componentWillReceiveProps === "function" || typeof instance.componentWillReceiveProps === "function")) {
    if (unresolvedOldProps !== unresolvedNewProps || oldContext !== nextContext) {
      callComponentWillReceiveProps(workInProgress, instance, newProps, nextContext);
    }
  }
  resetHasForceUpdateBeforeProcessing();
  const oldState = workInProgress.memoizedState;
  let newState = instance.state = oldState;
  processUpdateQueue(workInProgress, newProps, instance, renderLanes);
  suspendIfUpdateReadFromEntangledAsyncAction();
  newState = workInProgress.memoizedState;
  if (unresolvedOldProps === unresolvedNewProps && oldState === newState && !hasContextChanged() && !checkHasForceUpdateAfterProcessing() && !(current !== null && current.dependencies !== null && checkIfContextChanged(current.dependencies))) {
    if (typeof instance.componentDidUpdate === "function") {
      if (unresolvedOldProps !== current.memoizedProps || oldState !== current.memoizedState) {
        workInProgress.flags |= Update;
      }
    }
    if (typeof instance.getSnapshotBeforeUpdate === "function") {
      if (unresolvedOldProps !== current.memoizedProps || oldState !== current.memoizedState) {
        workInProgress.flags |= Snapshot;
      }
    }
    return false;
  }
  if (typeof getDerivedStateFromProps === "function") {
    applyDerivedStateFromProps(workInProgress, ctor, getDerivedStateFromProps, newProps);
    newState = workInProgress.memoizedState;
  }
  const shouldUpdate = checkHasForceUpdateAfterProcessing() || checkShouldComponentUpdate(workInProgress, ctor, oldProps, newProps, oldState, newState, nextContext) || current !== null && current.dependencies !== null && checkIfContextChanged(current.dependencies);
  if (shouldUpdate) {
    if (!hasNewLifecycles && (typeof instance.UNSAFE_componentWillUpdate === "function" || typeof instance.componentWillUpdate === "function")) {
      if (typeof instance.componentWillUpdate === "function") {
        instance.componentWillUpdate(newProps, newState, nextContext);
      }
      if (typeof instance.UNSAFE_componentWillUpdate === "function") {
        instance.UNSAFE_componentWillUpdate(newProps, newState, nextContext);
      }
    }
    if (typeof instance.componentDidUpdate === "function") {
      workInProgress.flags |= Update;
    }
    if (typeof instance.getSnapshotBeforeUpdate === "function") {
      workInProgress.flags |= Snapshot;
    }
  } else {
    if (typeof instance.componentDidUpdate === "function") {
      if (unresolvedOldProps !== current.memoizedProps || oldState !== current.memoizedState) {
        workInProgress.flags |= Update;
      }
    }
    if (typeof instance.getSnapshotBeforeUpdate === "function") {
      if (unresolvedOldProps !== current.memoizedProps || oldState !== current.memoizedState) {
        workInProgress.flags |= Snapshot;
      }
    }
    workInProgress.memoizedProps = newProps;
    workInProgress.memoizedState = newState;
  }
  instance.props = newProps;
  instance.state = newState;
  instance.context = nextContext;
  return shouldUpdate;
}
export function resolveClassComponentProps(Component: unknown, baseProps: Object): Object {
  let newProps = baseProps;
  if ("ref" in baseProps) {
    newProps = {} as unknown;
    for (const propName in baseProps) {
      if (propName !== "ref") {
        newProps[propName] = baseProps[propName];
      }
    }
  }
  const defaultProps = Component.defaultProps;
  if (defaultProps) {
    if (newProps === baseProps) {
      newProps = assign({}, newProps);
    }
    for (const propName in defaultProps) {
      if (newProps[propName] === undefined) {
        newProps[propName] = defaultProps[propName];
      }
    }
  }
  return newProps;
}
export { constructClassInstance, mountClassInstance, resumeMountClassInstance, updateClassInstance };