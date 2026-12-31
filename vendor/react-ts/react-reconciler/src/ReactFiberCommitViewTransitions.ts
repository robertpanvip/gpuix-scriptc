import type { ViewTransitionProps } from "shared/ReactTypes";
import type { Instance, InstanceMeasurement, Props } from "./ReactFiberConfig";
import type { Fiber } from "./ReactInternalTypes";
import type { ViewTransitionState } from "./ReactFiberViewTransitionComponent";
import { HostComponent, OffscreenComponent, ViewTransitionComponent } from "./ReactWorkTags";
import { NoFlags, Update, ViewTransitionStatic, ViewTransitionStaticParent, AffectedParentLayout, ViewTransitionNamedStatic } from "./ReactFiberFlags";
import { supportsMutation, isViewTransitionEnabledInPersistenceMode, applyViewTransitionName, restoreViewTransitionName, measureInstance, measureClonedInstance, hasInstanceChanged, hasInstanceAffectedParent, wasInstanceInViewport } from "./ReactFiberConfig";
import { scheduleViewTransitionEvent, scheduleGestureTransitionEvent } from "./ReactFiberWorkLoop";
import { getViewTransitionName, getViewTransitionClassName } from "./ReactFiberViewTransitionComponent";
import { trackAnimatingTask } from "./ReactProfilerTimer";
import { enableComponentPerformanceTrack, enableProfilerTimer, enableViewTransitionParentEnterExit } from "shared/ReactFeatureFlags";
export let shouldStartViewTransition: boolean = false;
export function resetShouldStartViewTransition(): void {
  shouldStartViewTransition = false;
}
export let appearingViewTransitions: Map<string, ViewTransitionState> = new Map();
export function resetAppearingViewTransitions(): void {
  appearingViewTransitions.clear();
}
export function trackAppearingViewTransition(name: string, state: ViewTransitionState): void {
  appearingViewTransitions.set(name, state);
}
export function trackEnterViewTransitions(placement: Fiber): void {
  if (placement.tag === ViewTransitionComponent || (placement.subtreeFlags & ViewTransitionStatic) !== NoFlags) {
    shouldStartViewTransition = true;
  }
}
export let viewTransitionCancelableChildren: null | Array<Instance | string | Props> = null;
export function pushViewTransitionCancelableScope(): null | Array<Instance | string | Props> {
  const prevChildren = viewTransitionCancelableChildren;
  viewTransitionCancelableChildren = null;
  return prevChildren;
}
export function popViewTransitionCancelableScope(prevChildren: null | Array<Instance | string | Props>): void {
  viewTransitionCancelableChildren = prevChildren;
}
import { viewTransitionHostInstanceIdx, resetViewTransitionHostInstanceIdx, bumpViewTransitionHostInstanceIdx } from "./ReactViewTransitionState";
function applyViewTransitionToHostInstances(fiber: Fiber, name: string, className: string | null | undefined, collectMeasurements: null | Array<InstanceMeasurement>, stopAtNestedViewTransitions: boolean): boolean {
  resetViewTransitionHostInstanceIdx();
  const inViewport = applyViewTransitionToHostInstancesRecursive(fiber.child, name, className, collectMeasurements, stopAtNestedViewTransitions);
  if (enableProfilerTimer && enableComponentPerformanceTrack && inViewport) {
    if (fiber._debugTask != null) {
      trackAnimatingTask((fiber._debugTask as ConsoleTask));
    }
  }
  return inViewport;
}
function applyViewTransitionToHostInstancesRecursive(child: null | Fiber, name: string, className: string | null | undefined, collectMeasurements: null | Array<InstanceMeasurement>, stopAtNestedViewTransitions: boolean): boolean {
  if (!supportsMutation) {
    if (isViewTransitionEnabledInPersistenceMode) {
      while (child !== null) {
        if (child.tag === HostComponent) {
          const instance: Instance = (child.stateNode as HostNode);
          shouldStartViewTransition = true;
          applyViewTransitionName(instance, viewTransitionHostInstanceIdx === 0 ? name : name + "_" + viewTransitionHostInstanceIdx, className);
          bumpViewTransitionHostInstanceIdx();
        } else if (child.tag === OffscreenComponent && child.memoizedState !== null) {} else if (child.tag === ViewTransitionComponent && stopAtNestedViewTransitions) {} else {
          applyViewTransitionToHostInstancesRecursive(child.child, name, className, collectMeasurements, stopAtNestedViewTransitions);
        }
        child = child.sibling;
      }
      return true;
    } else {
      return false;
    }
  }
  let inViewport = false;
  while (child !== null) {
    if (child.tag === HostComponent) {
      const instance: Instance = (child.stateNode as HostNode);
      if (collectMeasurements !== null) {
        const measurement = measureInstance(instance);
        collectMeasurements.push((measurement as InstanceMeasurement));
        if (wasInstanceInViewport(measurement)) {
          inViewport = true;
        }
      } else if (!inViewport) {
        if (wasInstanceInViewport(measureInstance(instance))) {
          inViewport = true;
        }
      }
      shouldStartViewTransition = true;
      applyViewTransitionName(instance, viewTransitionHostInstanceIdx === 0 ? name : name + "_" + viewTransitionHostInstanceIdx, className);
      bumpViewTransitionHostInstanceIdx();
    } else if (child.tag === OffscreenComponent && child.memoizedState !== null) {} else if (child.tag === ViewTransitionComponent && stopAtNestedViewTransitions) {} else {
      if (applyViewTransitionToHostInstancesRecursive(child.child, name, className, collectMeasurements, stopAtNestedViewTransitions)) {
        inViewport = true;
      }
    }
    child = child.sibling;
  }
  return inViewport;
}
function restoreViewTransitionOnHostInstances(child: null | Fiber, stopAtNestedViewTransitions: boolean): void {
  if (!supportsMutation) {
    return;
  }
  while (child !== null) {
    if (child.tag === HostComponent) {
      const instance: Instance = (child.stateNode as HostNode);
      restoreViewTransitionName(instance, child.memoizedProps);
    } else if (child.tag === OffscreenComponent && child.memoizedState !== null) {} else if (child.tag === ViewTransitionComponent && stopAtNestedViewTransitions) {} else {
      restoreViewTransitionOnHostInstances(child.child, stopAtNestedViewTransitions);
    }
    child = child.sibling;
  }
}
function commitAppearingPairViewTransitions(placement: Fiber): void {
  if ((placement.subtreeFlags & ViewTransitionNamedStatic) === NoFlags) {
    return;
  }
  let child = placement.child;
  while (child !== null) {
    if (child.tag === OffscreenComponent && child.memoizedState !== null) {} else {
      commitAppearingPairViewTransitions(child);
      if (child.tag === ViewTransitionComponent && (child.flags & ViewTransitionNamedStatic) !== NoFlags) {
        const instance: ViewTransitionState = (child.stateNode as ViewTransitionState);
        if (instance.paired) {
          const props: ViewTransitionProps = (child.memoizedProps as ViewTransitionProps);
          if (props.name == null || props.name === "auto") {
            throw new Error("Found a pair with an auto name. This is a bug in React.");
          }
          const name = props.name;
          const className: string | null | undefined = getViewTransitionClassName(props.default, props.share);
          if (className !== "none") {
            const inViewport = applyViewTransitionToHostInstances(child, name, className, null, false);
            if (!inViewport) {
              restoreViewTransitionOnHostInstances(child.child, false);
            }
          }
        }
      }
    }
    child = child.sibling;
  }
}
export function commitParentEnterViewTransitions(parent: Fiber, gesture: boolean): void {
  let child = parent.child;
  while (child !== null) {
    if (child.tag === OffscreenComponent && child.memoizedState !== null) {} else if (child.tag === ViewTransitionComponent) {
      const props: ViewTransitionProps = (child.memoizedProps as ViewTransitionProps);
      const hasParentClass = props.parentEnter !== undefined;
      const hasParentHandler = gesture ? props.onGestureParentEnter != null : props.onParentEnter != null;
      if (hasParentClass || hasParentHandler) {
        let relay = true;
        if (hasParentClass) {
          const state: ViewTransitionState = (child.stateNode as ViewTransitionState);
          const name = getViewTransitionName(props, state);
          const className: string | null | undefined = getViewTransitionClassName(props.default, props.parentEnter);
          if (className === "none") {
            relay = false;
          } else {
            applyViewTransitionToHostInstances(child, name, className, null, false);
            if (hasParentHandler) {
              if (gesture) {
                scheduleGestureTransitionEvent(child, props.onGestureParentEnter);
              } else {
                scheduleViewTransitionEvent(child, (props.onParentEnter as ((instance: HostNode, timeline: unknown, options: unknown, types: string[]) => void | (() => void)) | null | undefined));
              }
            }
          }
        } else {
          if (gesture) {
            scheduleGestureTransitionEvent(child, props.onGestureParentEnter);
          } else {
            scheduleViewTransitionEvent(child, (props.onParentEnter as ((instance: HostNode, timeline: unknown, options: unknown, types: string[]) => void | (() => void)) | null | undefined));
          }
        }
        if (relay) {
          commitParentEnterViewTransitions(child, gesture);
        }
      }
    } else if ((child.subtreeFlags & ViewTransitionStaticParent) !== NoFlags) {
      commitParentEnterViewTransitions(child, gesture);
    }
    child = child.sibling;
  }
}
export function commitParentExitViewTransitions(parent: Fiber, gesture: boolean): void {
  let child = parent.child;
  while (child !== null) {
    if (child.tag === OffscreenComponent && child.memoizedState !== null) {} else if (child.tag === ViewTransitionComponent) {
      const props: ViewTransitionProps = (child.memoizedProps as ViewTransitionProps);
      const hasParentClass = props.parentExit !== undefined;
      const hasParentHandler = gesture ? props.onGestureParentExit != null : props.onParentExit != null;
      if (hasParentClass || hasParentHandler) {
        let relay = true;
        if (hasParentClass) {
          const state: ViewTransitionState = (child.stateNode as ViewTransitionState);
          const name = getViewTransitionName(props, state);
          const className: string | null | undefined = getViewTransitionClassName(props.default, props.parentExit);
          if (className === "none") {
            relay = false;
          } else {
            applyViewTransitionToHostInstances(child, name, className, null, false);
            if (hasParentHandler) {
              if (gesture) {
                scheduleGestureTransitionEvent(child, props.onGestureParentExit);
              } else {
                scheduleViewTransitionEvent(child, (props.onParentExit as ((instance: HostNode, timeline: unknown, options: unknown, types: string[]) => void | (() => void)) | null | undefined));
              }
            }
          }
        } else {
          if (gesture) {
            scheduleGestureTransitionEvent(child, props.onGestureParentExit);
          } else {
            scheduleViewTransitionEvent(child, (props.onParentExit as ((instance: HostNode, timeline: unknown, options: unknown, types: string[]) => void | (() => void)) | null | undefined));
          }
        }
        if (relay) {
          commitParentExitViewTransitions(child, gesture);
        }
      }
    } else if ((child.subtreeFlags & ViewTransitionStaticParent) !== NoFlags) {
      commitParentExitViewTransitions(child, gesture);
    }
    child = child.sibling;
  }
}
function restoreParentEnterOrExitViewTransitions(parent: Fiber): void {
  let child = parent.child;
  while (child !== null) {
    if (child.tag === OffscreenComponent && child.memoizedState !== null) {} else if (child.tag === ViewTransitionComponent) {
      const props: ViewTransitionProps = (child.memoizedProps as ViewTransitionProps);
      const hasParentClass = props.parentEnter !== undefined || props.parentExit !== undefined;
      const hasParentHandler = props.onParentEnter != null || props.onParentExit != null || props.onGestureParentEnter != null || props.onGestureParentExit != null;
      if (hasParentClass) {
        restoreViewTransitionOnHostInstances(child.child, false);
      }
      if (hasParentClass || hasParentHandler) {
        restoreParentEnterOrExitViewTransitions(child);
      }
    } else if ((child.subtreeFlags & ViewTransitionStaticParent) !== NoFlags) {
      restoreParentEnterOrExitViewTransitions(child);
    }
    child = child.sibling;
  }
}
export function commitEnterViewTransitions(placement: Fiber, gesture: boolean): void {
  if (placement.tag === OffscreenComponent && placement.memoizedState !== null) {} else if (placement.tag === ViewTransitionComponent) {
    const state: ViewTransitionState = (placement.stateNode as ViewTransitionState);
    const props: ViewTransitionProps = (placement.memoizedProps as ViewTransitionProps);
    const name = getViewTransitionName(props, state);
    const className: string | null | undefined = getViewTransitionClassName(props.default, state.paired ? props.share : props.enter);
    if (className !== "none") {
      const inViewport = applyViewTransitionToHostInstances(placement, name, className, null, false);
      if (!inViewport) {
        restoreViewTransitionOnHostInstances(placement.child, false);
      } else {
        commitAppearingPairViewTransitions(placement);
        if (!state.paired) {
          if (gesture) {
            scheduleGestureTransitionEvent(placement, props.onGestureEnter);
          } else {
            scheduleViewTransitionEvent(placement, (props.onEnter as ((instance: HostNode, timeline: unknown, options: unknown, types: string[]) => void | (() => void)) | null | undefined));
          }
          if (enableViewTransitionParentEnterExit) {
            commitParentEnterViewTransitions(placement, gesture);
          }
        }
      }
    } else {
      commitAppearingPairViewTransitions(placement);
    }
  } else if ((placement.subtreeFlags & ViewTransitionStatic) !== NoFlags) {
    let child = placement.child;
    while (child !== null) {
      commitEnterViewTransitions(child, gesture);
      child = child.sibling;
    }
  } else {
    commitAppearingPairViewTransitions(placement);
  }
}
function commitDeletedPairViewTransitions(deletion: Fiber): void {
  if (appearingViewTransitions === null || appearingViewTransitions.size === 0) {
    return;
  }
  const pairs = appearingViewTransitions;
  if ((deletion.subtreeFlags & ViewTransitionNamedStatic) === NoFlags) {
    return;
  }
  let child = deletion.child;
  while (child !== null) {
    if (child.tag === OffscreenComponent && child.memoizedState !== null) {} else {
      if (child.tag === ViewTransitionComponent && (child.flags & ViewTransitionNamedStatic) !== NoFlags) {
        const props: ViewTransitionProps = (child.memoizedProps as ViewTransitionProps);
        const name = props.name;
        if (name != null && name !== "auto") {
          const pair = pairs.get(name);
          if (pair !== undefined) {
            const className: string | null | undefined = getViewTransitionClassName(props.default, props.share);
            if (className !== "none") {
              const inViewport = applyViewTransitionToHostInstances(child, name, className, null, false);
              if (!inViewport) {
                restoreViewTransitionOnHostInstances(child.child, false);
              } else {
                const oldInstance: ViewTransitionState = (child.stateNode as ViewTransitionState);
                const newInstance: ViewTransitionState = pair;
                newInstance.paired = oldInstance;
                oldInstance.paired = newInstance;
                scheduleViewTransitionEvent(child, (props.onShare as ((instance: HostNode, timeline: unknown, options: unknown, types: string[]) => void | (() => void)) | null | undefined));
              }
            }
            pairs.delete(name);
            if (pairs.size === 0) {
              break;
            }
          }
        }
      }
      commitDeletedPairViewTransitions(child);
    }
    child = child.sibling;
  }
}
export function commitExitViewTransitions(deletion: Fiber): void {
  if (deletion.tag === OffscreenComponent && deletion.memoizedState !== null) {} else if (deletion.tag === ViewTransitionComponent) {
    const props: ViewTransitionProps = (deletion.memoizedProps as ViewTransitionProps);
    const name = getViewTransitionName(props, (deletion.stateNode as ViewTransitionState));
    const pair = appearingViewTransitions !== null ? appearingViewTransitions.get(name) : undefined;
    const className: string | null | undefined = getViewTransitionClassName(props.default, pair !== undefined ? props.share : props.exit);
    if (className !== "none") {
      const inViewport = applyViewTransitionToHostInstances(deletion, name, className, null, false);
      if (!inViewport) {
        restoreViewTransitionOnHostInstances(deletion.child, false);
      } else if (pair !== undefined) {
        const oldInstance: ViewTransitionState = (deletion.stateNode as ViewTransitionState);
        const newInstance: ViewTransitionState = pair;
        newInstance.paired = oldInstance;
        oldInstance.paired = newInstance;
        appearingViewTransitions.delete(name);
        scheduleViewTransitionEvent(deletion, (props.onShare as ((instance: HostNode, timeline: unknown, options: unknown, types: string[]) => void | (() => void)) | null | undefined));
      } else {
        scheduleViewTransitionEvent(deletion, (props.onExit as ((instance: HostNode, timeline: unknown, options: unknown, types: string[]) => void | (() => void)) | null | undefined));
        if (enableViewTransitionParentEnterExit) {
          commitParentExitViewTransitions(deletion, false);
        }
      }
    }
    if (appearingViewTransitions !== null) {
      commitDeletedPairViewTransitions(deletion);
    }
  } else if ((deletion.subtreeFlags & ViewTransitionStatic) !== NoFlags) {
    let child = deletion.child;
    while (child !== null) {
      commitExitViewTransitions(child);
      child = child.sibling;
    }
  } else {
    if (appearingViewTransitions !== null) {
      commitDeletedPairViewTransitions(deletion);
    }
  }
}
export function commitBeforeUpdateViewTransition(current: Fiber, finishedWork: Fiber): void {
  const oldProps: ViewTransitionProps = (current.memoizedProps as ViewTransitionProps);
  const oldName = getViewTransitionName(oldProps, (current.stateNode as ViewTransitionState));
  const newProps: ViewTransitionProps = (finishedWork.memoizedProps as ViewTransitionProps);
  const className: string | null | undefined = getViewTransitionClassName(newProps.default, newProps.update);
  if (className === "none") {
    return;
  }
  applyViewTransitionToHostInstances(current, oldName, className, current.memoizedState = [], true);
}
export function commitNestedViewTransitions(changedParent: Fiber): void {
  let child = changedParent.child;
  while (child !== null) {
    if (child.tag === ViewTransitionComponent) {
      const props: ViewTransitionProps = (child.memoizedProps as ViewTransitionProps);
      const name = getViewTransitionName(props, (child.stateNode as ViewTransitionState));
      const className: string | null | undefined = getViewTransitionClassName(props.default, props.update);
      child.flags &= ~Update;
      if (className !== "none") {
        applyViewTransitionToHostInstances(child, name, className, child.memoizedState = [], false);
      }
    } else if ((child.subtreeFlags & ViewTransitionStatic) !== NoFlags) {
      commitNestedViewTransitions(child);
    }
    child = child.sibling;
  }
}
function restorePairedViewTransitions(parent: Fiber): void {
  if ((parent.subtreeFlags & ViewTransitionNamedStatic) === NoFlags) {
    return;
  }
  let child = parent.child;
  while (child !== null) {
    if (child.tag === OffscreenComponent && child.memoizedState !== null) {} else {
      if (child.tag === ViewTransitionComponent && (child.flags & ViewTransitionNamedStatic) !== NoFlags) {
        const instance: ViewTransitionState = (child.stateNode as ViewTransitionState);
        if (instance.paired !== null) {
          instance.paired = null;
          restoreViewTransitionOnHostInstances(child.child, false);
        }
      }
      restorePairedViewTransitions(child);
    }
    child = child.sibling;
  }
}
export function restoreEnterOrExitViewTransitions(fiber: Fiber): void {
  if (fiber.tag === OffscreenComponent && fiber.memoizedState !== null) {} else if (fiber.tag === ViewTransitionComponent) {
    const instance: ViewTransitionState = (fiber.stateNode as ViewTransitionState);
    instance.paired = null;
    restoreViewTransitionOnHostInstances(fiber.child, false);
    if (enableViewTransitionParentEnterExit) {
      restoreParentEnterOrExitViewTransitions(fiber);
    }
    restorePairedViewTransitions(fiber);
  } else if ((fiber.subtreeFlags & ViewTransitionStatic) !== NoFlags) {
    let child = fiber.child;
    while (child !== null) {
      restoreEnterOrExitViewTransitions(child);
      child = child.sibling;
    }
  } else {
    restorePairedViewTransitions(fiber);
  }
}
export function restoreUpdateViewTransition(current: Fiber, finishedWork: Fiber): void {
  restoreViewTransitionOnHostInstances(current.child, true);
  restoreViewTransitionOnHostInstances(finishedWork.child, true);
}
export function restoreUpdateViewTransitionForGesture(current: Fiber, finishedWork: Fiber): void {
  restoreViewTransitionOnHostInstances(current.child, true);
}
export function restoreNestedViewTransitions(changedParent: Fiber): void {
  let child = changedParent.child;
  while (child !== null) {
    if (child.tag === ViewTransitionComponent) {
      restoreViewTransitionOnHostInstances(child.child, false);
    } else if ((child.subtreeFlags & ViewTransitionStatic) !== NoFlags) {
      restoreNestedViewTransitions(child);
    }
    child = child.sibling;
  }
}
export function measureViewTransitionHostInstances(parentViewTransition: Fiber, child: null | Fiber, newName: string, oldName: string, className: string | null | undefined, previousMeasurements: null | Array<InstanceMeasurement>, stopAtNestedViewTransitions: boolean): boolean {
  resetViewTransitionHostInstanceIdx();
  return measureViewTransitionHostInstancesRecursive(parentViewTransition, child, newName, oldName, className, previousMeasurements, stopAtNestedViewTransitions);
}
function measureViewTransitionHostInstancesRecursive(parentViewTransition: Fiber, child: null | Fiber, newName: string, oldName: string, className: string | null | undefined, previousMeasurements: null | Array<InstanceMeasurement>, stopAtNestedViewTransitions: boolean): boolean {
  if (!supportsMutation) {
    if (isViewTransitionEnabledInPersistenceMode) {
      while (child !== null) {
        if (child.tag === HostComponent) {
          const instance: Instance = (child.stateNode as HostNode);
          if (previousMeasurements == null || viewTransitionHostInstanceIdx >= previousMeasurements.length) {
            parentViewTransition.flags |= AffectedParentLayout;
          }
          if ((parentViewTransition.flags & Update) !== NoFlags) {
            applyViewTransitionName(instance, viewTransitionHostInstanceIdx === 0 ? newName : newName + "_" + viewTransitionHostInstanceIdx, className);
          }
          bumpViewTransitionHostInstanceIdx();
        } else if (child.tag === OffscreenComponent && child.memoizedState !== null) {} else if (child.tag === ViewTransitionComponent && stopAtNestedViewTransitions) {
          parentViewTransition.flags |= child.flags & AffectedParentLayout;
        } else {
          measureViewTransitionHostInstancesRecursive(parentViewTransition, child.child, newName, oldName, className, previousMeasurements, stopAtNestedViewTransitions);
        }
        child = child.sibling;
      }
      return true;
    } else {
      return false;
    }
  }
  let inViewport = false;
  while (child !== null) {
    if (child.tag === HostComponent) {
      const instance: Instance = (child.stateNode as HostNode);
      if (previousMeasurements !== null && viewTransitionHostInstanceIdx < previousMeasurements.length) {
        const previousMeasurement = previousMeasurements[viewTransitionHostInstanceIdx];
        const nextMeasurement = measureInstance(instance);
        if (wasInstanceInViewport(previousMeasurement) || wasInstanceInViewport(nextMeasurement)) {
          inViewport = true;
        }
        if ((parentViewTransition.flags & Update) === NoFlags && hasInstanceChanged(previousMeasurement, nextMeasurement)) {
          parentViewTransition.flags |= Update;
        }
        if (hasInstanceAffectedParent(previousMeasurement, nextMeasurement)) {
          parentViewTransition.flags |= AffectedParentLayout;
        }
      } else {
        parentViewTransition.flags |= AffectedParentLayout;
      }
      if ((parentViewTransition.flags & Update) !== NoFlags) {
        applyViewTransitionName(instance, viewTransitionHostInstanceIdx === 0 ? newName : newName + "_" + viewTransitionHostInstanceIdx, className);
      }
      if (!inViewport || (parentViewTransition.flags & Update) === NoFlags) {
        if (viewTransitionCancelableChildren === null) {
          viewTransitionCancelableChildren = [];
        }
        viewTransitionCancelableChildren.push(instance, viewTransitionHostInstanceIdx === 0 ? oldName : oldName + "_" + viewTransitionHostInstanceIdx, (child.memoizedProps as string | HostNode | Props));
      }
      bumpViewTransitionHostInstanceIdx();
    } else if (child.tag === OffscreenComponent && child.memoizedState !== null) {} else if (child.tag === ViewTransitionComponent && stopAtNestedViewTransitions) {
      parentViewTransition.flags |= child.flags & AffectedParentLayout;
    } else {
      if (measureViewTransitionHostInstancesRecursive(parentViewTransition, child.child, newName, oldName, className, previousMeasurements, stopAtNestedViewTransitions)) {
        inViewport = true;
      }
    }
    child = child.sibling;
  }
  return inViewport;
}
export function measureUpdateViewTransition(current: Fiber, finishedWork: Fiber, gesture: boolean): boolean {
  const oldFiber = gesture ? finishedWork : current;
  const newFiber = gesture ? current : finishedWork;
  const props: ViewTransitionProps = (newFiber.memoizedProps as ViewTransitionProps);
  const state: ViewTransitionState = (newFiber.stateNode as ViewTransitionState);
  const newName = getViewTransitionName(props, state);
  const oldName = getViewTransitionName((oldFiber.memoizedProps as ViewTransitionProps), state);
  const className: string | null | undefined = getViewTransitionClassName(props.default, props.update);
  if (className === "none") {
    return false;
  }
  let previousMeasurements: null | Array<InstanceMeasurement>;
  if (gesture) {
    const clones = state.clones;
    if (clones === null) {
      previousMeasurements = null;
    } else {
      previousMeasurements = (clones.map(measureClonedInstance) as InstanceMeasurement[]);
    }
  } else {
    previousMeasurements = (oldFiber.memoizedState as InstanceMeasurement[] | null);
    oldFiber.memoizedState = null;
  }
  const inViewport = measureViewTransitionHostInstances(finishedWork, newFiber.child, newName, oldName, className, previousMeasurements, true);
  const previousCount = previousMeasurements === null ? 0 : previousMeasurements.length;
  if (viewTransitionHostInstanceIdx !== previousCount) {
    finishedWork.flags |= AffectedParentLayout;
  }
  return inViewport;
}
export function measureNestedViewTransitions(changedParent: Fiber, gesture: boolean): void {
  let child = changedParent.child;
  while (child !== null) {
    if (child.tag === ViewTransitionComponent) {
      const props: ViewTransitionProps = (child.memoizedProps as ViewTransitionProps);
      const state: ViewTransitionState = (child.stateNode as ViewTransitionState);
      const name = getViewTransitionName(props, state);
      const className: string | null | undefined = getViewTransitionClassName(props.default, props.update);
      let previousMeasurements: null | Array<InstanceMeasurement>;
      if (gesture) {
        const clones = state.clones;
        if (clones === null) {
          previousMeasurements = null;
        } else {
          previousMeasurements = (clones.map(measureClonedInstance) as InstanceMeasurement[]);
        }
      } else {
        previousMeasurements = (child.memoizedState as InstanceMeasurement[] | null);
        child.memoizedState = null;
      }
      const inViewport = measureViewTransitionHostInstances(child, child.child, name, name, className, previousMeasurements, false);
      if ((child.flags & Update) === NoFlags || !inViewport) {} else {
        if (gesture) {
          scheduleGestureTransitionEvent(child, props.onGestureUpdate);
        } else {
          scheduleViewTransitionEvent(child, (props.onUpdate as ((instance: HostNode, timeline: unknown, options: unknown, types: string[]) => void | (() => void)) | null | undefined));
        }
      }
    } else if ((child.subtreeFlags & ViewTransitionStatic) !== NoFlags) {
      measureNestedViewTransitions(child, gesture);
    }
    child = child.sibling;
  }
}