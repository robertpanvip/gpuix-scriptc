import type { ViewTransitionProps, ProfilerProps, ProfilerPhase } from "shared/ReactTypes";
import type { Fiber } from "./ReactInternalTypes";
import type { UpdateQueue } from "./ReactFiberClassUpdateQueue";
import type { FunctionComponentUpdateQueue } from "./ReactFiberHooks";
import type { HookFlags } from "./ReactHookEffectTags";
import type { FragmentInstanceType } from "./ReactFiberConfig";
import type { ViewTransitionState } from "./ReactFiberViewTransitionComponent";
import { getViewTransitionName } from "./ReactFiberViewTransitionComponent";
import { enableProfilerTimer, enableProfilerCommitHooks, enableProfilerNestedUpdatePhase, enableSchedulingProfiler, enableViewTransition } from "shared/ReactFeatureFlags";
import { ClassComponent, Fragment, HostComponent, HostHoistable, HostSingleton, ViewTransitionComponent } from "./ReactWorkTags";
import { NoFlags } from "./ReactFiberFlags";
import getComponentNameFromFiber from "react-reconciler/src/getComponentNameFromFiber";
import { resolveClassComponentProps } from "./ReactFiberClassComponent";
import { recordEffectDuration, startEffectTimer, isCurrentUpdateNested } from "./ReactProfilerTimer";
import { NoMode, ProfileMode } from "./ReactTypeOfMode";
import { commitCallbacks, commitHiddenCallbacks } from "./ReactFiberClassUpdateQueue";
import { getPublicInstance, createViewTransitionInstance, createFragmentInstance } from "./ReactFiberConfig";
import { captureCommitPhaseError, setIsRunningInsertionEffect } from "./ReactFiberWorkLoop";
import { NoFlags as NoHookEffect, Layout as HookLayout, Insertion as HookInsertion, Passive as HookPassive } from "./ReactHookEffectTags";
import { didWarnAboutReassigningProps } from "./ReactFiberBeginWork";
import { markComponentPassiveEffectMountStarted, markComponentPassiveEffectMountStopped, markComponentPassiveEffectUnmountStarted, markComponentPassiveEffectUnmountStopped, markComponentLayoutEffectMountStarted, markComponentLayoutEffectMountStopped, markComponentLayoutEffectUnmountStarted, markComponentLayoutEffectUnmountStopped } from "./ReactFiberDevToolsHook";
import { callComponentDidMountInDEV, callComponentDidUpdateInDEV, callComponentWillUnmountInDEV, callCreateInDEV, callDestroyInDEV } from "./ReactFiberCallUserSpace";
import { runWithFiberInDEV } from "./ReactCurrentFiber";
function shouldProfile(current: Fiber): boolean {
  return enableProfilerTimer && enableProfilerCommitHooks && (current.mode & ProfileMode) !== NoMode;
}
export function commitHookLayoutEffects(finishedWork: Fiber, hookFlags: HookFlags) {
  if (shouldProfile(finishedWork)) {
    startEffectTimer();
    commitHookEffectListMount(hookFlags, finishedWork);
    recordEffectDuration(finishedWork);
  } else {
    commitHookEffectListMount(hookFlags, finishedWork);
  }
}
export function commitHookLayoutUnmountEffects(finishedWork: Fiber, nearestMountedAncestor: null | Fiber, hookFlags: HookFlags) {
  if (shouldProfile(finishedWork)) {
    startEffectTimer();
    commitHookEffectListUnmount(hookFlags, finishedWork, nearestMountedAncestor);
    recordEffectDuration(finishedWork);
  } else {
    commitHookEffectListUnmount(hookFlags, finishedWork, nearestMountedAncestor);
  }
}
export function commitHookEffectListMount(flags: HookFlags, finishedWork: Fiber) {
  try {
    const updateQueue: FunctionComponentUpdateQueue | null = finishedWork.functionComponentUpdateQueue;
    const lastEffect = updateQueue !== null ? updateQueue.lastEffect : null;
    const count = updateQueue !== null ? updateQueue.effectCount : 0;
    if (lastEffect !== null) {
      let effect = lastEffect.next;
      for (let i = 0; i < count; i++) {
        if (effect === null) break;
        if ((effect.tag & flags) === flags) {
          if (enableSchedulingProfiler) {
            if ((flags & HookPassive) !== NoHookEffect) {
              markComponentPassiveEffectMountStarted(finishedWork);
            } else if ((flags & HookLayout) !== NoHookEffect) {
              markComponentLayoutEffectMountStarted(finishedWork);
            }
          }
          let destroy;
          {
            const create = effect.create;
            const inst = effect.inst;
            destroy = create();
            inst.destroy = destroy;
          }
          if (enableSchedulingProfiler) {
            if ((flags & HookPassive) !== NoHookEffect) {
              markComponentPassiveEffectMountStopped();
            } else if ((flags & HookLayout) !== NoHookEffect) {
              markComponentLayoutEffectMountStopped();
            }
          }
          
        }
        effect = effect.next;
      }
    }
  } catch (error) {
    captureCommitPhaseError(finishedWork, finishedWork.return, error);
  }
}
export function commitHookEffectListUnmount(flags: HookFlags, finishedWork: Fiber, nearestMountedAncestor: Fiber | null) {
  try {
    const updateQueue: FunctionComponentUpdateQueue | null = finishedWork.functionComponentUpdateQueue;
    const lastEffect = updateQueue !== null ? updateQueue.lastEffect : null;
    const count = updateQueue !== null ? updateQueue.effectCount : 0;
    if (lastEffect !== null) {
      let effect = lastEffect.next;
      for (let i = 0; i < count; i++) {
        if (effect === null) break;
        if ((effect.tag & flags) === flags) {
          const inst = effect.inst;
          const destroy = inst.destroy;
          if (destroy !== undefined) {
            inst.destroy = undefined;
            if (enableSchedulingProfiler) {
              if ((flags & HookPassive) !== NoHookEffect) {
                markComponentPassiveEffectUnmountStarted(finishedWork);
              } else if ((flags & HookLayout) !== NoHookEffect) {
                markComponentLayoutEffectUnmountStarted(finishedWork);
              }
            }
            
            safelyCallDestroy(finishedWork, nearestMountedAncestor, destroy);
            
            if (enableSchedulingProfiler) {
              if ((flags & HookPassive) !== NoHookEffect) {
                markComponentPassiveEffectUnmountStopped();
              } else if ((flags & HookLayout) !== NoHookEffect) {
                markComponentLayoutEffectUnmountStopped();
              }
            }
          }
        }
        effect = effect.next;
      }
    }
  } catch (error) {
    captureCommitPhaseError(finishedWork, finishedWork.return, error);
  }
}
export function commitHookPassiveMountEffects(finishedWork: Fiber, hookFlags: HookFlags) {
  if (shouldProfile(finishedWork)) {
    startEffectTimer();
    commitHookEffectListMount(hookFlags, finishedWork);
    recordEffectDuration(finishedWork);
  } else {
    commitHookEffectListMount(hookFlags, finishedWork);
  }
}
export function commitHookPassiveUnmountEffects(finishedWork: Fiber, nearestMountedAncestor: null | Fiber, hookFlags: HookFlags) {
  if (shouldProfile(finishedWork)) {
    startEffectTimer();
    commitHookEffectListUnmount(hookFlags, finishedWork, nearestMountedAncestor);
    recordEffectDuration(finishedWork);
  } else {
    commitHookEffectListUnmount(hookFlags, finishedWork, nearestMountedAncestor);
  }
}
export function commitClassLayoutLifecycles(finishedWork: Fiber, current: Fiber | null) {
  const instance = finishedWork.stateNode;
  if (current === null) {
    
    if (shouldProfile(finishedWork)) {
      startEffectTimer();
      {
        try {
          (instance as { componentDidMount: (...args: Array<unknown>) => unknown }).componentDidMount();
        } catch (error) {
          captureCommitPhaseError(finishedWork, finishedWork.return, error);
        }
      }
      recordEffectDuration(finishedWork);
    } else {
      {
        try {
          (instance as { componentDidMount: (...args: Array<unknown>) => unknown }).componentDidMount();
        } catch (error) {
          captureCommitPhaseError(finishedWork, finishedWork.return, error);
        }
      }
    }
  } else {
    const prevProps = resolveClassComponentProps(finishedWork.type, (current.memoizedProps as Object));
    const prevState = current.memoizedState;
    
    if (shouldProfile(finishedWork)) {
      startEffectTimer();
      {
        try {
          (instance as { componentDidUpdate: (...args: Array<unknown>) => unknown }).componentDidUpdate(prevProps, prevState, (instance as Record<string | symbol, unknown>).__reactInternalSnapshotBeforeUpdate);
        } catch (error) {
          captureCommitPhaseError(finishedWork, finishedWork.return, error);
        }
      }
      recordEffectDuration(finishedWork);
    } else {
      {
        try {
          (instance as { componentDidUpdate: (...args: Array<unknown>) => unknown }).componentDidUpdate(prevProps, prevState, (instance as Record<string | symbol, unknown>).__reactInternalSnapshotBeforeUpdate);
        } catch (error) {
          captureCommitPhaseError(finishedWork, finishedWork.return, error);
        }
      }
    }
  }
}
export function commitClassDidMount(finishedWork: Fiber) {
  const instance = finishedWork.stateNode;
  if (typeof (instance as DynamicValue).componentDidMount === "function") {
    {
      try {
        (instance as { componentDidMount: (...args: Array<unknown>) => unknown }).componentDidMount();
      } catch (error) {
        captureCommitPhaseError(finishedWork, finishedWork.return, error);
      }
    }
  }
}
export function commitClassCallbacks(finishedWork: Fiber) {
  const updateQueue: UpdateQueue<unknown> | null = finishedWork.updateQueue as UpdateQueue<unknown> | null;
  if (updateQueue !== null) {
    const instance = finishedWork.stateNode;
    
    try {
      {
        commitCallbacks(updateQueue, instance);
      }
    } catch (error) {
      captureCommitPhaseError(finishedWork, finishedWork.return, error);
    }
  }
}
export function commitClassHiddenCallbacks(finishedWork: Fiber) {
  const updateQueue: UpdateQueue<unknown> | null = finishedWork.updateQueue as UpdateQueue<unknown> | null;
  if (updateQueue !== null) {
    const instance = finishedWork.stateNode;
    try {
      {
        commitHiddenCallbacks(updateQueue, instance);
      }
    } catch (error) {
      captureCommitPhaseError(finishedWork, finishedWork.return, error);
    }
  }
}
export function commitRootCallbacks(finishedWork: Fiber) {
  const updateQueue: UpdateQueue<unknown> | null = finishedWork.updateQueue as UpdateQueue<unknown> | null;
  if (updateQueue !== null) {
    let instance: unknown = null;
    if (finishedWork.child !== null) {
      switch (finishedWork.child.tag) {
        case HostSingleton:
        case HostComponent:
          instance = getPublicInstance((finishedWork.child.stateNode as HostNode));
          break;
        case ClassComponent:
          instance = finishedWork.child.stateNode;
          break;
      }
    }
    try {
      {
        commitCallbacks(updateQueue, instance);
      }
    } catch (error) {
      captureCommitPhaseError(finishedWork, finishedWork.return, error);
    }
  }
}
let didWarnAboutUndefinedSnapshotBeforeUpdate: Set<unknown> | null = null;

function callGetSnapshotBeforeUpdates(instance: unknown, prevProps: unknown, prevState: unknown) {
  return (instance as { getSnapshotBeforeUpdate: (...args: Array<unknown>) => unknown }).getSnapshotBeforeUpdate(prevProps, prevState);
}
export function commitClassSnapshot(finishedWork: Fiber, current: Fiber) {
  const prevProps = current.memoizedProps;
  const prevState = current.memoizedState;
  const instance = finishedWork.stateNode;
  
  try {
    const resolvedPrevProps = resolveClassComponentProps(finishedWork.type, (prevProps as Object));
    let snapshot;
    {
      snapshot = callGetSnapshotBeforeUpdates(instance, resolvedPrevProps, prevState);
    }
    (instance as Record<string | symbol, unknown>).__reactInternalSnapshotBeforeUpdate = snapshot;
  } catch (error) {
    captureCommitPhaseError(finishedWork, finishedWork.return, error);
  }
}
export function safelyCallComponentWillUnmount(current: Fiber, nearestMountedAncestor: Fiber | null, instance: unknown) {
  (instance as Record<string | symbol, unknown>).props = resolveClassComponentProps(current.type, (current.memoizedProps as Object));
  (instance as DynamicValue).state = (current.memoizedState as DynamicValue);
  if (shouldProfile(current)) {
    startEffectTimer();
    {
      try {
        (instance as { componentWillUnmount: (...args: Array<unknown>) => unknown }).componentWillUnmount();
      } catch (error) {
        captureCommitPhaseError(current, nearestMountedAncestor, error);
      }
    }
    recordEffectDuration(current);
  } else {
    {
      try {
        (instance as { componentWillUnmount: (...args: Array<unknown>) => unknown }).componentWillUnmount();
      } catch (error) {
        captureCommitPhaseError(current, nearestMountedAncestor, error);
      }
    }
  }
}
function commitAttachRef(finishedWork: Fiber) {
  const ref = finishedWork.ref;
  if (ref !== null) {
    let instanceToUse;
    switch (finishedWork.tag) {
      case HostHoistable:
      case HostSingleton:
      case HostComponent:
        instanceToUse = getPublicInstance((finishedWork.stateNode as HostNode));
        break;
      case ViewTransitionComponent:
        {
          if (enableViewTransition) {
            const instance: ViewTransitionState = (finishedWork.stateNode as ViewTransitionState);
            const props: ViewTransitionProps = (finishedWork.memoizedProps as ViewTransitionProps);
            const name = getViewTransitionName(props, instance);
            if (instance.ref === null || (instance.ref as { name: unknown }).name !== name) {
              instance.ref = (createViewTransitionInstance(name) as HostNode | null);
            }
            instanceToUse = instance.ref;
            break;
          }
          instanceToUse = finishedWork.stateNode;
          break;
        }
      case Fragment:
        {
          const instance: null | FragmentInstanceType = (finishedWork.stateNode as HostNode | null);
          if (instance === null) {
            finishedWork.stateNode = createFragmentInstance(finishedWork);
          }
          instanceToUse = finishedWork.stateNode;
          break;
        }
      default:
        instanceToUse = finishedWork.stateNode;
    }
    if (typeof ref === "function") {
      if (shouldProfile(finishedWork)) {
        try {
          startEffectTimer();
          finishedWork.refCleanup = ref(instanceToUse) as unknown;
        } finally {
          recordEffectDuration(finishedWork);
        }
      } else {
        finishedWork.refCleanup = ref(instanceToUse) as unknown;
      }
    } else {
      
      ref.current = instanceToUse;
    }
  }
}
export function safelyAttachRef(current: Fiber, nearestMountedAncestor: Fiber | null) {
  try {
    {
      commitAttachRef(current);
    }
  } catch (error) {
    captureCommitPhaseError(current, nearestMountedAncestor, error);
  }
}
export function safelyDetachRef(current: Fiber, nearestMountedAncestor: Fiber | null) {
  const ref = current.ref;
  const refCleanup = current.refCleanup;
  if (ref !== null) {
    if (typeof refCleanup === "function") {
      try {
        if (shouldProfile(current)) {
          try {
            startEffectTimer();
            {
              refCleanup();
            }
          } finally {
            recordEffectDuration(current);
          }
        } else {
          {
            refCleanup();
          }
        }
      } catch (error) {
        captureCommitPhaseError(current, nearestMountedAncestor, error);
      } finally {
        current.refCleanup = null;
        const finishedWork = current.alternate;
        if (finishedWork != null) {
          finishedWork.refCleanup = null;
        }
      }
    } else if (typeof ref === "function") {
      try {
        if (shouldProfile(current)) {
          try {
            startEffectTimer();
            {
              ref(null);
            }
          } finally {
            recordEffectDuration(current);
          }
        } else {
          {
            ref(null);
          }
        }
      } catch (error) {
        captureCommitPhaseError(current, nearestMountedAncestor, error);
      }
    } else {
      ref.current = null;
    }
  }
}
function safelyCallDestroy(current: Fiber, nearestMountedAncestor: Fiber | null, destroy: (() => void) | ((arg0: {}) => void), resource?: {} | void | null) {
  const destroy_: () => void = resource == null ? (destroy as () => void) : () => (destroy as (r: {}) => void)(resource);
  {
    try {
      destroy_();
    } catch (error) {
      captureCommitPhaseError(current, nearestMountedAncestor, error);
    }
  }
}
function commitProfiler(finishedWork: Fiber, current: Fiber | null, commitStartTime: number, effectDuration: number) {
  const {
    id,
    onCommit,
    onRender
  } = finishedWork.memoizedProps as ProfilerProps;
  let phase: ProfilerPhase = current === null ? "mount" : "update";
  if (enableProfilerNestedUpdatePhase) {
    if (isCurrentUpdateNested()) {
      phase = "nested-update";
    }
  }
  if (typeof onRender === "function") {
    onRender(id, phase, (finishedWork.actualDuration as number), (finishedWork.treeBaseDuration as number), (finishedWork.actualStartTime as number), commitStartTime);
  }
  if (enableProfilerCommitHooks) {
    if (typeof onCommit === "function") {
      onCommit(id, phase, effectDuration, commitStartTime);
    }
  }
}
export function commitProfilerUpdate(finishedWork: Fiber, current: Fiber | null, commitStartTime: number, effectDuration: number) {
  if (enableProfilerTimer) {
    try {
      {
        commitProfiler(finishedWork, current, commitStartTime, effectDuration);
      }
    } catch (error) {
      captureCommitPhaseError(finishedWork, finishedWork.return, error);
    }
  }
}
function commitProfilerPostCommitImpl(finishedWork: Fiber, current: Fiber | null, commitStartTime: number, passiveEffectDuration: number): void {
  const {
    id,
    onPostCommit
  } = (finishedWork.memoizedProps as { id: number; onPostCommit: unknown });
  let phase = current === null ? "mount" : "update";
  if (enableProfilerNestedUpdatePhase) {
    if (isCurrentUpdateNested()) {
      phase = "nested-update";
    }
  }
  if (typeof onPostCommit === "function") {
    onPostCommit(id, phase, passiveEffectDuration, commitStartTime);
  }
}
export function commitProfilerPostCommit(finishedWork: Fiber, current: Fiber | null, commitStartTime: number, passiveEffectDuration: number) {
  try {
    {
      commitProfilerPostCommitImpl(finishedWork, current, commitStartTime, passiveEffectDuration);
    }
  } catch (error) {
    captureCommitPhaseError(finishedWork, finishedWork.return, error);
  }
}