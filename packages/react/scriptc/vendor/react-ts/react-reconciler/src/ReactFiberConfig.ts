// GPUI renderer host configuration for the statically compiled React 19 reconciler.
//
// Mirrors pan's mutation-based protocol (`packages/react/src/reconciler/host-config.ts`):
// host nodes carry numeric GPUI element ids; every host callback translates into a
// MutationRenderer call on the container, flushed atomically in `resetAfterCommit`.
// No `Object.defineProperties` object-shape mutation, no runtime code generation:
// every export is a fixed-signature static function/value for scriptc.

export interface HostNode {
  id: number
  type: string
  props: Record<string, unknown>
  ref?: unknown
  name?: string
}

export interface HostTextNode {
  id: number
  text: string
}

export interface MutationRenderer {
  createElement(id: number, elementType: string): void
  destroyElement(id: number): number[]
  appendChild(parentId: number, childId: number): void
  insertBefore(parentId: number, childId: number, beforeId: number): void
  setStyle(id: number, style: unknown): void
  flushMutations(): void
}

export interface PanContainer {
  renderer: MutationRenderer
  ids: { nextElementId: number }
  portalTarget?: HostNode
}

const hostNodeContainers = new WeakMap<HostNode | HostTextNode, PanContainer>()

function containerFor(node: HostNode | HostTextNode): PanContainer {
  const container = hostNodeContainers.get(node)
  if (container === undefined) {
    throw new Error("GPUI host node does not belong to a root")
  }
  return container
}

function nextId(container: PanContainer): number {
  return ++container.ids.nextElementId
}

let currentUpdatePriority = 0
let activeHostConfig: Record<string, unknown> | null = null

export type ActivityInstance = HostNode
export type ChildSet = Array<HostNode | HostTextNode>
export type Container = PanContainer
export type FormInstance = HostNode
export type FragmentInstanceType = HostNode
export type GestureTimeline = null
export type HoistableRoot = PanContainer
export type HostContext = { isInsideText: boolean }
export type HydratableInstance = HostNode | HostTextNode
export type Instance = HostNode
export type InstanceMeasurement = { x: number; y: number; width: number; height: number }
export type NoTimeout = number
export type Props = Record<string, unknown>
export type PublicInstance = HostNode
export type RendererInspectionConfig = null
export type Resource = unknown
export type RunningViewTransition = null
export type SuspendedState = null
export type SuspenseInstance = HostNode
export type TextInstance = HostTextNode
export type TimeoutHandle = number
export type TransitionStatus = number
export type Type = string
export type ViewTransitionInstance = HostNode


import type { ReactContext } from "shared/ReactTypes";

// Exact signatures of the hostConfig methods delegated to at runtime.
// All members are optional: @ts-pan/react implements the mutation subset.
export interface HostConfig {
  HostTransitionContext?: ReactContext<unknown>;
  scheduleTimeout?: (fn: () => void, delay?: number) => unknown;
  afterActiveInstanceBlur?: () => unknown;
  appendChild?: (parent: HostNode, child: HostNode | HostTextNode) => void;
  appendChildToContainer?: (container: PanContainer, child: HostNode | HostTextNode) => void;
  appendInitialChild?: (parent: HostNode, child: HostNode | HostTextNode) => void;
  beforeActiveInstanceBlur?: (_a0: unknown) => unknown;
  cancelTimeout?: (id: number) => void;
  clearContainer?: (_a0: PanContainer) => unknown;
  commitMount?: (_a0: HostNode, _a1: Type, _a2: Props, _a3: unknown) => unknown;
  commitTextUpdate?: (_a0: HostTextNode, _a1: string, _a2: string) => unknown;
  commitUpdate?: (_a0: HostNode, _a1: Type, _a2: Props, _a3: Props, _a4: unknown) => unknown;
  createInstance?: (type: Type, props: Props, rootContainer: PanContainer, _a3?: HostContext, _a4?: unknown) => HostNode;
  createTextInstance?: (text: string, rootContainer: PanContainer, _a2?: HostContext, _a3?: unknown, _a4?: unknown) => HostTextNode;
  detachDeletedInstance?: (_a0: HostNode) => unknown;
  finalizeInitialChildren?: (_a0: HostNode, _a1: Type, _a2: Props, _a3: HostContext) => boolean;
  getChildHostContext?: (_a0: HostContext, _a1: Type) => unknown;
  getCurrentUpdatePriority?: () => number;
  getInstanceFromNode?: (_a0: unknown) => unknown;
  getInstanceFromScope?: (_a0: unknown) => unknown;
  getPublicInstance?: (instance: HostNode) => unknown;
  getRootHostContext?: (_a0: PanContainer) => unknown;
  hideInstance?: (_a0: HostNode) => unknown;
  hideTextInstance?: (_a0: HostTextNode) => unknown;
  insertBefore?: (parent: HostNode, child: HostNode | HostTextNode, beforeChild: HostNode | HostTextNode) => void;
  insertInContainerBefore?: (container: PanContainer, child: HostNode | HostTextNode, beforeChild: HostNode | HostTextNode) => void;
  maySuspendCommit?: (_a0: unknown, _a1: unknown) => boolean;
  preloadInstance?: (_a0: unknown, _a1: unknown, _a2: unknown) => boolean;
  prepareForCommit?: (_a0: PanContainer) => unknown;
  preparePortalMount?: (_a0: PanContainer) => unknown;
  prepareScopeUpdate?: (_a0: unknown, _a1: unknown) => unknown;
  removeChild?: (parent: HostNode, child: HostNode | HostTextNode) => void;
  removeChildFromContainer?: (container: PanContainer, child: HostNode | HostTextNode) => void;
  requestPostPaintCallback?: (_a0: unknown) => unknown;
  resetAfterCommit?: (container: PanContainer) => void;
  resetFormInstance?: (_a0: unknown) => unknown;
  resolveEventTimeStamp?: () => number;
  resolveEventType?: () => unknown;
  resolveUpdatePriority?: () => number;
  setCurrentUpdatePriority?: (priority: number) => void;
  shouldAttemptEagerTransition?: () => boolean;
  shouldSetTextContent?: (_a0: Type, _a1: Props) => boolean;
  startSuspendingCommit?: () => unknown;
  suspendInstance?: (_a0: unknown, _a1: unknown, _a2: unknown, _a3: unknown) => unknown;
  trackSchedulerEvent?: () => unknown;
  unhideInstance?: (_a0: HostNode, _a1: Props) => unknown;
  unhideTextInstance?: (_a0: HostTextNode, _a1: string) => unknown;
  waitForCommitToBeReady?: (_a0: unknown, _a1: unknown) => unknown;
}

export let HostTransitionContext: ReactContext<unknown> = { id: 0, $$typeof: 0, _currentValue: null, _currentValue2: null, _threadCount: 0, Provider: null, Consumer: null, displayName: undefined };
export const NotPendingTransition = null;
export function acquireResource(_a0: unknown, _a1: unknown, _a2: unknown): unknown { return null; }
export function acquireSingletonInstance(_a0: unknown, _a1: unknown, _a2: unknown, _a3: unknown): unknown { return null; }
export function addViewTransitionFinishedListener(_a0: unknown, _a1: unknown): unknown { return null; }
export function afterActiveInstanceBlur(): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.afterActiveInstanceBlur;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn();
    }
  }
 return null; }
export function appendChild(parent: HostNode, child: HostNode | HostTextNode): void {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.appendChild;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      fn(parent, child);
      return;
    }
  }

  containerFor(parent).renderer.appendChild(parent.id, child.id);
}
export function appendChildToContainer(container: PanContainer, child: HostNode | HostTextNode): void {
  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.appendChildToContainer;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      fn(container, child);
      return;
    }
  }

  const target = container.portalTarget;
  if (target !== undefined) container.renderer.appendChild(target.id, child.id);
}
export function appendChildToContainerChildSet(_a0: unknown, _a1: unknown): unknown { return null; }
export function appendInitialChild(parent: HostNode, child: HostNode | HostTextNode): void {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.appendInitialChild;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      fn(parent, child);
      return;
    }
  }

  containerFor(parent).renderer.appendChild(parent.id, child.id);
}
export function applyViewTransitionName(_a0: unknown, _a1: unknown, _a2: unknown): unknown { return null; }
export function beforeActiveInstanceBlur(_a0: unknown): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.beforeActiveInstanceBlur;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0);
    }
  }
 return null; }
export function bindToConsole(_a0: unknown, _a1: unknown, _a2: unknown): unknown { return null; }
export function canHydrateActivityInstance(_a0: unknown, _a1: unknown): unknown { return null; }
export function canHydrateFormStateMarker(_a0: unknown, _a1: unknown): unknown { return null; }
export function canHydrateInstance(_a0: unknown, _a1: unknown, _a2: unknown, _a3: unknown): unknown { return null; }
export function canHydrateSuspenseInstance(_a0: unknown, _a1: unknown): unknown { return null; }
export function canHydrateTextInstance(_a0: unknown, _a1: unknown, _a2: unknown): unknown { return null; }
export function cancelRootViewTransitionName(_a0: unknown): unknown { return null; }
export function cancelTimeout(id: number): void {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.cancelTimeout;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      fn(id);
      return;
    }
  }
}
export function cancelViewTransitionName(_a0: unknown, _a1: unknown, _a2: unknown): unknown { return null; }
export function clearContainer(_a0: PanContainer): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.clearContainer;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0);
    }
  }
 return null; }
export function clearSuspenseBoundary(_a0: unknown, _a1: unknown): unknown { return null; }
export function clearSuspenseBoundaryFromContainer(_a0: unknown, _a1: unknown): unknown { return null; }
export function cloneHiddenInstance(_a0: unknown, _a1: unknown, _a2: unknown): unknown { return null; }
export function cloneHiddenTextInstance(_a0: unknown, _a1: unknown): unknown { return null; }
export function cloneInstance(_a0: unknown, _a1: unknown, _a2: unknown, _a3: unknown, _a4: unknown, _a5: unknown): unknown { return null; }
export function cloneMutableInstance(_a0: unknown, _a1: unknown): unknown { return null; }
export function cloneMutableTextInstance(_a0: unknown): unknown { return null; }
export function cloneRootViewTransitionContainer(_a0: unknown): unknown { return null; }
export function cloneTextInstance(_a0: unknown, _a1: unknown, _a2: unknown, _a3: unknown, _a4: unknown): unknown { return null; }
export function commitHydratedActivityInstance(_a0: unknown): unknown { return null; }
export function commitHydratedContainer(_a0: unknown): unknown { return null; }
export function commitHydratedInstance(_a0: unknown, _a1: unknown, _a2: unknown, _a3: unknown): unknown { return null; }
export function commitHydratedSuspenseInstance(_a0: unknown): unknown { return null; }
export function commitMount(_a0: HostNode, _a1: Type, _a2: Props, _a3: unknown): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.commitMount;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0, _a1, _a2, _a3);
    }
  }
 return null; }
export function commitNewChildToFragmentInstance(_a0: unknown, _a1: unknown): unknown { return null; }
export function commitTextUpdate(_a0: HostTextNode, _a1: string, _a2: string): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.commitTextUpdate;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0, _a1, _a2);
    }
  }
 return null; }
export function commitUpdate(_a0: HostNode, _a1: Type, _a2: Props, _a3: Props, _a4: unknown): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.commitUpdate;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0, _a1, _a2, _a3, _a4);
    }
  }
 return null; }
export function createContainerChildSet(): unknown { return null; }
export function createFragmentInstance(_a0: unknown): unknown { return null; }
export function createHoistableInstance(_a0: unknown, _a1: unknown, _a2: unknown, _a3: unknown): unknown { return null; }
export function createInstance(type: Type, props: Props, rootContainer: PanContainer, _a3?: HostContext, _a4?: unknown): HostNode {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.createInstance;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(type, props, rootContainer, _a3, _a4) as HostNode;
    }
  }

  const instance: HostNode = { id: nextId(rootContainer), type, props };
  hostNodeContainers.set(instance, rootContainer);
  return instance;
}
export function createTextInstance(text: string, rootContainer: PanContainer, _a2?: HostContext, _a3?: unknown, _a4?: unknown): HostTextNode {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.createTextInstance;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(text, rootContainer, _a2, _a3, _a4) as HostTextNode;
    }
  }

  const instance: HostTextNode = { id: nextId(rootContainer), text };
  hostNodeContainers.set(instance, rootContainer);
  return instance;
}
export function createViewTransitionInstance(_a0: unknown): unknown { return null; }
export function deleteChildFromFragmentInstance(_a0: unknown, _a1: unknown): unknown { return null; }
export function describeHydratableInstanceForDevWarnings(_a0: unknown): unknown { return null; }
export function detachDeletedInstance(_a0: HostNode): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.detachDeletedInstance;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0);
    }
  }
 return null; }
export function diffHydratedPropsForDevWarnings(_a0: unknown, _a1: unknown, _a2: unknown, _a3: unknown): unknown { return null; }
export function diffHydratedTextForDevWarnings(_a0: unknown, _a1: unknown, _a2: unknown): unknown { return null; }
export const extraDevToolsConfig = null;
export function finalizeContainerChildren(_a0: unknown, _a1: unknown): unknown { return null; }
export function finalizeHydratedChildren(_a0: unknown, _a1: unknown, _a2: unknown, _a3: unknown): unknown { return null; }
export function finalizeInitialChildren(_a0: HostNode, _a1: Type, _a2: Props, _a3: HostContext): boolean {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.finalizeInitialChildren;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0, _a1, _a2, _a3) as boolean;
    }
  }
 return false; }
export function findFiberRoot(_a0: unknown): unknown { return null; }
export function flushHydrationEvents(): unknown { return null; }
export function getBoundingRect(_a0: unknown): unknown { return null; }
export function getChildHostContext(_a0: HostContext, _a1: Type): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.getChildHostContext;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0, _a1);
    }
  }
 return null; }
export function getCurrentGestureOffset(_a0: unknown): number { return 0; }
export function getCurrentUpdatePriority(): number {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.getCurrentUpdatePriority;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn() as number;
    }
  }
 return currentUpdatePriority; }
export function getFirstHydratableChild(_a0: unknown): unknown { return null; }
export function getFirstHydratableChildWithinActivityInstance(_a0: unknown): unknown { return null; }
export function getFirstHydratableChildWithinContainer(_a0: unknown): unknown { return null; }
export function getFirstHydratableChildWithinSingleton(_a0: unknown, _a1: unknown, _a2: unknown): unknown { return null; }
export function getFirstHydratableChildWithinSuspenseInstance(_a0: unknown): unknown { return null; }
export function getHoistableRoot(_a0: unknown): unknown { return null; }
export function getInstanceFromNode(_a0: unknown): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.getInstanceFromNode;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0);
    }
  }
 return null; }
export function getInstanceFromScope(_a0: unknown): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.getInstanceFromScope;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0);
    }
  }
 return null; }
export function getNextHydratableInstanceAfterActivityInstance(_a0: unknown): unknown { return null; }
export function getNextHydratableInstanceAfterSuspenseInstance(_a0: unknown): unknown { return null; }
export function getNextHydratableSibling(_a0: unknown): unknown { return null; }
export function getNextHydratableSiblingAfterSingleton(_a0: unknown, _a1: unknown): unknown { return null; }
export function getPublicInstance(instance: HostNode): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.getPublicInstance;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(instance);
    }
  }
 return instance; }
export function getResource(_a0: unknown, _a1: unknown, _a2: unknown, _a3: unknown): unknown { return null; }
export function getRootHostContext(_a0: PanContainer): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.getRootHostContext;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0);
    }
  }
 return null; }
export function getSuspendedCommitReason(_a0: unknown, _a1: unknown): unknown { return null; }
export function getSuspenseInstanceFallbackErrorDetails(_a0: unknown): unknown { return null; }
export function getTextContent(_a0: unknown): unknown { return null; }
export function hasInstanceAffectedParent(_a0: unknown, _a1: unknown): unknown { return null; }
export function hasInstanceChanged(_a0: unknown, _a1: unknown): unknown { return null; }
export function hideDehydratedBoundary(_a0: unknown): unknown { return null; }
export function hideInstance(_a0: HostNode): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.hideInstance;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0);
    }
  }
 return null; }
export function hideTextInstance(_a0: HostTextNode): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.hideTextInstance;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0);
    }
  }
 return null; }
export function hydrateActivityInstance(_a0: unknown, _a1: unknown): unknown { return null; }
export function hydrateHoistable(_a0: unknown, _a1: unknown, _a2: unknown, _a3: unknown): unknown { return null; }
export function hydrateInstance(_a0: unknown, _a1: unknown, _a2: unknown, _a3: unknown, _a4: unknown): unknown { return null; }
export function hydrateSuspenseInstance(_a0: unknown, _a1: unknown): unknown { return null; }
export function hydrateTextInstance(_a0: unknown, _a1: unknown, _a2: unknown, _a3: unknown): unknown { return null; }
export function insertBefore(parent: HostNode, child: HostNode | HostTextNode, beforeChild: HostNode | HostTextNode): void {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.insertBefore;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      fn(parent, child, beforeChild);
      return;
    }
  }

  containerFor(parent).renderer.insertBefore(parent.id, child.id, beforeChild.id);
}
export function insertInContainerBefore(container: PanContainer, child: HostNode | HostTextNode, beforeChild: HostNode | HostTextNode): void {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.insertInContainerBefore;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      fn(container, child, beforeChild);
      return;
    }
  }

  const target = container.portalTarget;
  if (target !== undefined) container.renderer.insertBefore(target.id, child.id, beforeChild.id);
}
export function isFormStateMarkerMatching(_a0: unknown): boolean { return false; }
export function isHiddenSubtree(_a0: unknown): boolean { return false; }
export function isHostHoistableType(_a0: unknown, _a1: unknown, _a2: unknown): boolean { return false; }
export function isHostSingletonType(_a0: unknown): boolean { return false; }
export const isPrimaryRenderer = true;
export function isSingletonScope(_a0: unknown): boolean { return false; }
export function isSuspenseInstanceFallback(_a0: unknown): boolean { return false; }
export function isSuspenseInstancePending(_a0: unknown): boolean { return false; }
export const isViewTransitionEnabledInPersistenceMode = false;
export function matchAccessibilityRole(_a0: unknown, _a1: unknown): boolean { return false; }
export function mayResourceSuspendCommit(_a0: unknown): boolean { return false; }
export function maySuspendCommit(_a0: unknown, _a1: unknown): boolean {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.maySuspendCommit;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0, _a1) as boolean;
    }
  }
 return false; }
export function maySuspendCommitInSyncRender(_a0: unknown, _a1: unknown): boolean { return false; }
export function maySuspendCommitOnUpdate(_a0: unknown, _a1: unknown, _a2: unknown): boolean { return false; }
export function measureClonedInstance(): unknown { return null; }
export function measureInstance(_a0: unknown): unknown { return null; }
export function mountHoistable(_a0: unknown, _a1: unknown, _a2: unknown): unknown { return null; }
export const noTimeout = -1;
export function preloadInstance(_a0: unknown, _a1: unknown, _a2: unknown): boolean {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.preloadInstance;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0, _a1, _a2) as boolean;
    }
  }
 return false; }
export function preloadResource(_a0: unknown): unknown { return null; }
export function prepareForCommit(_a0: PanContainer): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.prepareForCommit;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0);
    }
  }
 return null; }
export function preparePortalMount(_a0: PanContainer): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.preparePortalMount;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0);
    }
  }
 return null; }
export function prepareScopeUpdate(_a0: unknown, _a1: unknown): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.prepareScopeUpdate;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0, _a1);
    }
  }
 return null; }
export function prepareToCommitHoistables(): unknown { return null; }
export function registerSuspenseInstanceRetry(_a0: unknown, _a1: unknown): unknown { return null; }
export function releaseResource(_a0: unknown): unknown { return null; }
export function releaseSingletonInstance(_a0: unknown, _a1: unknown, _a2: unknown): unknown { return null; }
export function removeChild(parent: HostNode, child: HostNode | HostTextNode): void {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.removeChild;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      fn(parent, child);
      return;
    }
  }

  containerFor(parent).renderer.destroyElement(child.id);
}
export function removeChildFromContainer(container: PanContainer, child: HostNode | HostTextNode): void {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.removeChildFromContainer;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      fn(container, child);
      return;
    }
  }

  container.renderer.destroyElement(child.id);
}
export function removeRootViewTransitionClone(_a0: unknown, _a1: unknown): unknown { return null; }
export const rendererPackageName = "@ts-pan/react";
export const rendererVersion = "0.11.0";
export function replaceContainerChildren(_a0: unknown, _a1: unknown): unknown { return null; }
export function requestPostPaintCallback(_a0: unknown): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.requestPostPaintCallback;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0);
    }
  }
 return null; }
export function resetAfterCommit(container: PanContainer): void {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.resetAfterCommit;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      fn(container);
      return;
    }
  }
 container.renderer.flushMutations(); }
export function resetFormInstance(_a0: unknown): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.resetFormInstance;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0);
    }
  }
 return null; }
export function resetTextContent(_a0: unknown): unknown { return null; }
export function resolveEventTimeStamp(): number {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.resolveEventTimeStamp;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn() as number;
    }
  }
 return Date.now(); }
export function resolveEventType(): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.resolveEventType;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn();
    }
  }
 return null; }
export function resolveSingletonInstance(_a0: unknown, _a1: unknown, _a2: unknown, _a3: unknown, _a4: unknown): unknown { return null; }
export function resolveUpdatePriority(): number {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.resolveUpdatePriority;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn() as number;
    }
  }
 return currentUpdatePriority; }
export function restoreRootViewTransitionName(_a0: unknown): unknown { return null; }
export function restoreViewTransitionName(_a0: unknown, _a1: unknown): unknown { return null; }
export function scheduleMicrotask(fn: () => void): void { queueMicrotask(fn); }
export function scheduleTimeout(fn: () => void, delay?: number): unknown {
  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.scheduleTimeout;
    const fn2: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn2 !== null) {
      return fn2(fn, delay);
    }
  }
  return setTimeout(fn, delay);
}
export function setCurrentUpdatePriority(priority: number): void {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.setCurrentUpdatePriority;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      fn(priority);
      return;
    }
  }
 currentUpdatePriority = priority; }
export function setFocusIfFocusable(_a0: unknown): unknown { return null; }
export function setupIntersectionObserver(_a0: unknown, _a1: unknown, _a2: unknown): unknown { return null; }
export function shouldAttemptEagerTransition(): boolean {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.shouldAttemptEagerTransition;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn() as boolean;
    }
  }
 return false; }
export function shouldDeleteUnhydratedTailInstances(_a0: unknown): boolean { return false; }
export function shouldSetTextContent(_a0: Type, _a1: Props): boolean {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.shouldSetTextContent;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0, _a1) as boolean;
    }
  }
 return false; }
export function startGestureTransition(_a0: unknown, _a1: unknown, _a2: unknown, _a3: unknown, _a4: unknown, _a5: unknown, _a6: unknown, _a7: unknown, _a8: unknown, _a9: unknown): unknown { return null; }
export function startSuspendingCommit(): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.startSuspendingCommit;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn();
    }
  }
 return null; }
export function startViewTransition(_a0: unknown, _a1: unknown, _a2: unknown, _a3: unknown, _a4: unknown, _a5: unknown, _a6: unknown, _a7: unknown, _a8: unknown, _a9: unknown, _a10: unknown): unknown { return null; }
export function stopViewTransition(_a0: unknown): unknown { return null; }
export const supportsHydration = false;
export const supportsMicrotasks = true;
export const supportsMutation = true;
export const supportsPersistence = false;
export const supportsResources = false;
export const supportsSingletons = false;
export const supportsTestSelectors = false;
export function suspendInstance(_a0: unknown, _a1: unknown, _a2: unknown, _a3: unknown): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.suspendInstance;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0, _a1, _a2, _a3);
    }
  }
 return null; }
export function suspendOnActiveViewTransition(_a0: unknown, _a1: unknown): unknown { return null; }
export function suspendResource(_a0: unknown, _a1: unknown, _a2: unknown, _a3: unknown): unknown { return null; }
export function trackSchedulerEvent(): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.trackSchedulerEvent;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn();
    }
  }
 return null; }
export function unhideDehydratedBoundary(_a0: unknown): unknown { return null; }
export function unhideInstance(_a0: HostNode, _a1: Props): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.unhideInstance;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0, _a1);
    }
  }
 return null; }
export function unhideTextInstance(_a0: HostTextNode, _a1: string): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.unhideTextInstance;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0, _a1);
    }
  }
 return null; }
export function unmountHoistable(_a0: unknown): unknown { return null; }
export function updateFragmentInstanceFiber(_a0: unknown, _a1: unknown): unknown { return null; }
export function validateHydratableInstance(_a0: unknown, _a1: unknown, _a2: unknown): boolean { return false; }
export function validateHydratableTextInstance(_a0: unknown, _a1: unknown): boolean { return false; }
export function waitForCommitToBeReady(_a0: unknown, _a1: unknown): unknown {  if (activeHostConfig !== null) {
    const candidate: unknown = activeHostConfig.waitForCommitToBeReady;
    const fn: ((...args: Array<unknown>) => unknown) | null =
      typeof candidate === "function" ? (candidate as (...args: Array<unknown>) => unknown) : null;
    if (fn !== null) {
      return fn(_a0, _a1);
    }
  }
 return null; }
export function wasInstanceInViewport(_a0: unknown): unknown { return null; }

// Bridge the runtime hostConfig passed to ReactReconciler(hostConfig) into the
// statically compiled React 19 reconciler. Without an injected config, the
// fixed-signature GPUI defaults above remain in effect.
export function configureHostConfig(config: Record<string, unknown>): void {
  activeHostConfig = config;
  const ctx = config.HostTransitionContext;
  if (ctx !== undefined && ctx !== null) {
    HostTransitionContext = ctx as ReactContext<unknown>;
  }
}
