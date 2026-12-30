// GPUI renderer host configuration for the statically compiled React 19 reconciler.
//
// Mirrors gpuix's mutation-based protocol (`packages/react/src/reconciler/host-config.ts`):
// host nodes carry numeric GPUI element ids; every host callback translates into a
// MutationRenderer call on the container, flushed atomically in `resetAfterCommit`.
// No `Object.defineProperties` object-shape mutation, no runtime code generation:
// every export is a fixed-signature static function/value for scriptc.

export interface HostNode {
  id: number
  type: string
  props: Record<string, unknown>
  ref?: any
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
  setProperty(id: number, name: string, value: unknown): void
  removeProperty(id: number, name: string): void
  flushMutations(): void
}

export interface GpuixContainer {
  renderer: MutationRenderer
  ids: { nextElementId: number }
  portalTarget?: HostNode
}

const hostNodeContainers = new WeakMap<HostNode | HostTextNode, GpuixContainer>()

function containerFor(node: HostNode | HostTextNode): GpuixContainer {
  const container = hostNodeContainers.get(node)
  if (container === undefined) {
    throw new Error("GPUI host node does not belong to a root")
  }
  return container
}

function nextId(container: GpuixContainer): number {
  return ++container.ids.nextElementId
}

let currentUpdatePriority = 0
let activeHostConfig: Record<string, any> | null = null

export type ActivityInstance = HostNode
export type ChildSet = Array<HostNode | HostTextNode>
export type Container = GpuixContainer
export type FormInstance = HostNode
export type FragmentInstanceType = HostNode
export type GestureTimeline = null
export type HoistableRoot = GpuixContainer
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

export let HostTransitionContext: any = { $$typeof: 0, _currentValue: null, _currentValue2: null, _threadCount: 0, Provider: null, Consumer: null, displayName: undefined };
export const NotPendingTransition = null;
export function acquireResource(_a0: any, _a1: any, _a2: any): any { return null; }
export function acquireSingletonInstance(_a0: any, _a1: any, _a2: any, _a3: any): any { return null; }
export function addViewTransitionFinishedListener(_a0: any, _a1: any): any { return null; }
export function afterActiveInstanceBlur(): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.afterActiveInstanceBlur;
    if (typeof fn === "function") {
      return fn();
    }
  }
 return null; }
export function appendChild(parent: any, child: any): void {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.appendChild;
    if (typeof fn === "function") {
      fn(parent, child);
      return;
    }
  }

  containerFor(parent).renderer.appendChild(parent.id, child.id);
}
export function appendChildToContainer(container: any, child: any): void {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.appendChildToContainer;
    if (typeof fn === "function") {
      fn(container, child);
      return;
    }
  }

  const target = container.portalTarget;
  if (target !== undefined) container.renderer.appendChild(target.id, child.id);
}
export function appendChildToContainerChildSet(_a0: any, _a1: any): any { return null; }
export function appendInitialChild(parent: any, child: any): void {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.appendInitialChild;
    if (typeof fn === "function") {
      fn(parent, child);
      return;
    }
  }

  containerFor(parent).renderer.appendChild(parent.id, child.id);
}
export function applyViewTransitionName(_a0: any, _a1: any, _a2: any): any { return null; }
export function beforeActiveInstanceBlur(_a0: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.beforeActiveInstanceBlur;
    if (typeof fn === "function") {
      return fn(_a0);
    }
  }
 return null; }
export function bindToConsole(_a0: any, _a1: any, _a2: any): any { return null; }
export function canHydrateActivityInstance(_a0: any, _a1: any): any { return null; }
export function canHydrateFormStateMarker(_a0: any, _a1: any): any { return null; }
export function canHydrateInstance(_a0: any, _a1: any, _a2: any, _a3: any): any { return null; }
export function canHydrateSuspenseInstance(_a0: any, _a1: any): any { return null; }
export function canHydrateTextInstance(_a0: any, _a1: any, _a2: any): any { return null; }
export function cancelRootViewTransitionName(_a0: any): any { return null; }
export function cancelTimeout(id: any): void {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.cancelTimeout;
    if (typeof fn === "function") {
      fn(id);
      return;
    }
  }
}
export function cancelViewTransitionName(_a0: any, _a1: any, _a2: any): any { return null; }
export function clearContainer(_a0: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.clearContainer;
    if (typeof fn === "function") {
      return fn(_a0);
    }
  }
 return null; }
export function clearSuspenseBoundary(_a0: any, _a1: any): any { return null; }
export function clearSuspenseBoundaryFromContainer(_a0: any, _a1: any): any { return null; }
export function cloneHiddenInstance(_a0: any, _a1: any, _a2: any): any { return null; }
export function cloneHiddenTextInstance(_a0: any, _a1: any): any { return null; }
export function cloneInstance(_a0: any, _a1: any, _a2: any, _a3: any, _a4: any, _a5: any): any { return null; }
export function cloneMutableInstance(_a0: any, _a1: any): any { return null; }
export function cloneMutableTextInstance(_a0: any): any { return null; }
export function cloneRootViewTransitionContainer(_a0: any): any { return null; }
export function cloneTextInstance(_a0: any, _a1: any, _a2: any, _a3: any, _a4: any): any { return null; }
export function commitHydratedActivityInstance(_a0: any): any { return null; }
export function commitHydratedContainer(_a0: any): any { return null; }
export function commitHydratedInstance(_a0: any, _a1: any, _a2: any, _a3: any): any { return null; }
export function commitHydratedSuspenseInstance(_a0: any): any { return null; }
export function commitMount(_a0: any, _a1: any, _a2: any, _a3: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.commitMount;
    if (typeof fn === "function") {
      return fn(_a0, _a1, _a2, _a3);
    }
  }
 return null; }
export function commitNewChildToFragmentInstance(_a0: any, _a1: any): any { return null; }
export function commitTextUpdate(_a0: any, _a1: any, _a2: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.commitTextUpdate;
    if (typeof fn === "function") {
      return fn(_a0, _a1, _a2);
    }
  }
 return null; }
export function commitUpdate(_a0: any, _a1: any, _a2: any, _a3: any, _a4: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.commitUpdate;
    if (typeof fn === "function") {
      return fn(_a0, _a1, _a2, _a3, _a4);
    }
  }
 return null; }
export function createContainerChildSet(): any { return null; }
export function createFragmentInstance(_a0: any): any { return null; }
export function createHoistableInstance(_a0: any, _a1: any, _a2: any, _a3: any): any { return null; }
export function createInstance(type: any, props: any, rootContainer: any, _a3?: any, _a4?: any): HostNode {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.createInstance;
    if (typeof fn === "function") {
      return fn(type, props, rootContainer, _a3, _a4);
    }
  }

  const instance: HostNode = { id: nextId(rootContainer), type, props };
  hostNodeContainers.set(instance, rootContainer);
  return instance;
}
export function createTextInstance(text: any, rootContainer: any, _a2?: any, _a3?: any, _a4?: any): HostTextNode {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.createTextInstance;
    if (typeof fn === "function") {
      return fn(text, rootContainer, _a2, _a3, _a4);
    }
  }

  const instance: HostTextNode = { id: nextId(rootContainer), text };
  hostNodeContainers.set(instance, rootContainer);
  return instance;
}
export function createViewTransitionInstance(_a0: any): any { return null; }
export function deleteChildFromFragmentInstance(_a0: any, _a1: any): any { return null; }
export function describeHydratableInstanceForDevWarnings(_a0: any): any { return null; }
export function detachDeletedInstance(_a0: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.detachDeletedInstance;
    if (typeof fn === "function") {
      return fn(_a0);
    }
  }
 return null; }
export function diffHydratedPropsForDevWarnings(_a0: any, _a1: any, _a2: any, _a3: any): any { return null; }
export function diffHydratedTextForDevWarnings(_a0: any, _a1: any, _a2: any): any { return null; }
export const extraDevToolsConfig = null;
export function finalizeContainerChildren(_a0: any, _a1: any): any { return null; }
export function finalizeHydratedChildren(_a0: any, _a1: any, _a2: any, _a3: any): any { return null; }
export function finalizeInitialChildren(_a0: any, _a1: any, _a2: any, _a3: any): boolean {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.finalizeInitialChildren;
    if (typeof fn === "function") {
      return fn(_a0, _a1, _a2, _a3);
    }
  }
 return false; }
export function findFiberRoot(_a0: any): any { return null; }
export function flushHydrationEvents(): any { return null; }
export function getBoundingRect(_a0: any): any { return null; }
export function getChildHostContext(_a0: any, _a1: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.getChildHostContext;
    if (typeof fn === "function") {
      return fn(_a0, _a1);
    }
  }
 return null; }
export function getCurrentGestureOffset(_a0: any): number { return 0; }
export function getCurrentUpdatePriority(): number {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.getCurrentUpdatePriority;
    if (typeof fn === "function") {
      return fn();
    }
  }
 return currentUpdatePriority; }
export function getFirstHydratableChild(_a0: any): any { return null; }
export function getFirstHydratableChildWithinActivityInstance(_a0: any): any { return null; }
export function getFirstHydratableChildWithinContainer(_a0: any): any { return null; }
export function getFirstHydratableChildWithinSingleton(_a0: any, _a1: any, _a2: any): any { return null; }
export function getFirstHydratableChildWithinSuspenseInstance(_a0: any): any { return null; }
export function getHoistableRoot(_a0: any): any { return null; }
export function getInstanceFromNode(_a0: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.getInstanceFromNode;
    if (typeof fn === "function") {
      return fn(_a0);
    }
  }
 return null; }
export function getInstanceFromScope(_a0: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.getInstanceFromScope;
    if (typeof fn === "function") {
      return fn(_a0);
    }
  }
 return null; }
export function getNextHydratableInstanceAfterActivityInstance(_a0: any): any { return null; }
export function getNextHydratableInstanceAfterSuspenseInstance(_a0: any): any { return null; }
export function getNextHydratableSibling(_a0: any): any { return null; }
export function getNextHydratableSiblingAfterSingleton(_a0: any, _a1: any): any { return null; }
export function getPublicInstance(instance: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.getPublicInstance;
    if (typeof fn === "function") {
      return fn(instance);
    }
  }
 return instance; }
export function getResource(_a0: any, _a1: any, _a2: any, _a3: any): any { return null; }
export function getRootHostContext(_a0: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.getRootHostContext;
    if (typeof fn === "function") {
      return fn(_a0);
    }
  }
 return null; }
export function getSuspendedCommitReason(_a0: any, _a1: any): any { return null; }
export function getSuspenseInstanceFallbackErrorDetails(_a0: any): any { return null; }
export function getTextContent(_a0: any): any { return null; }
export function hasInstanceAffectedParent(_a0: any, _a1: any): any { return null; }
export function hasInstanceChanged(_a0: any, _a1: any): any { return null; }
export function hideDehydratedBoundary(_a0: any): any { return null; }
export function hideInstance(_a0: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.hideInstance;
    if (typeof fn === "function") {
      return fn(_a0);
    }
  }
 return null; }
export function hideTextInstance(_a0: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.hideTextInstance;
    if (typeof fn === "function") {
      return fn(_a0);
    }
  }
 return null; }
export function hydrateActivityInstance(_a0: any, _a1: any): any { return null; }
export function hydrateHoistable(_a0: any, _a1: any, _a2: any, _a3: any): any { return null; }
export function hydrateInstance(_a0: any, _a1: any, _a2: any, _a3: any, _a4: any): any { return null; }
export function hydrateSuspenseInstance(_a0: any, _a1: any): any { return null; }
export function hydrateTextInstance(_a0: any, _a1: any, _a2: any, _a3: any): any { return null; }
export function insertBefore(parent: any, child: any, beforeChild: any): void {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.insertBefore;
    if (typeof fn === "function") {
      fn(parent, child, beforeChild);
      return;
    }
  }

  containerFor(parent).renderer.insertBefore(parent.id, child.id, beforeChild.id);
}
export function insertInContainerBefore(container: any, child: any, beforeChild: any): void {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.insertInContainerBefore;
    if (typeof fn === "function") {
      fn(container, child, beforeChild);
      return;
    }
  }

  const target = container.portalTarget;
  if (target !== undefined) container.renderer.insertBefore(target.id, child.id, beforeChild.id);
}
export function isFormStateMarkerMatching(_a0: any): boolean { return false; }
export function isHiddenSubtree(_a0: any): boolean { return false; }
export function isHostHoistableType(_a0: any, _a1: any, _a2: any): boolean { return false; }
export function isHostSingletonType(_a0: any): boolean { return false; }
export const isPrimaryRenderer = true;
export function isSingletonScope(_a0: any): boolean { return false; }
export function isSuspenseInstanceFallback(_a0: any): boolean { return false; }
export function isSuspenseInstancePending(_a0: any): boolean { return false; }
export const isViewTransitionEnabledInPersistenceMode = false;
export function matchAccessibilityRole(_a0: any, _a1: any): boolean { return false; }
export function mayResourceSuspendCommit(_a0: any): boolean { return false; }
export function maySuspendCommit(_a0: any, _a1: any): boolean {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.maySuspendCommit;
    if (typeof fn === "function") {
      return fn(_a0, _a1);
    }
  }
 return false; }
export function maySuspendCommitInSyncRender(_a0: any, _a1: any): boolean { return false; }
export function maySuspendCommitOnUpdate(_a0: any, _a1: any, _a2: any): boolean { return false; }
export function measureClonedInstance(): any { return null; }
export function measureInstance(_a0: any): any { return null; }
export function mountHoistable(_a0: any, _a1: any, _a2: any): any { return null; }
export const noTimeout = -1;
export function preloadInstance(_a0: any, _a1: any, _a2: any): boolean {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.preloadInstance;
    if (typeof fn === "function") {
      return fn(_a0, _a1, _a2);
    }
  }
 return false; }
export function preloadResource(_a0: any): any { return null; }
export function prepareForCommit(_a0: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.prepareForCommit;
    if (typeof fn === "function") {
      return fn(_a0);
    }
  }
 return null; }
export function preparePortalMount(_a0: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.preparePortalMount;
    if (typeof fn === "function") {
      return fn(_a0);
    }
  }
 return null; }
export function prepareScopeUpdate(_a0: any, _a1: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.prepareScopeUpdate;
    if (typeof fn === "function") {
      return fn(_a0, _a1);
    }
  }
 return null; }
export function prepareToCommitHoistables(): any { return null; }
export function registerSuspenseInstanceRetry(_a0: any, _a1: any): any { return null; }
export function releaseResource(_a0: any): any { return null; }
export function releaseSingletonInstance(_a0: any, _a1: any, _a2: any): any { return null; }
export function removeChild(parent: any, child: any): void {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.removeChild;
    if (typeof fn === "function") {
      fn(parent, child);
      return;
    }
  }

  containerFor(parent).renderer.destroyElement(child.id);
}
export function removeChildFromContainer(container: any, child: any): void {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.removeChildFromContainer;
    if (typeof fn === "function") {
      fn(container, child);
      return;
    }
  }

  container.renderer.destroyElement(child.id);
}
export function removeRootViewTransitionClone(_a0: any, _a1: any): any { return null; }
export const rendererPackageName = "@gpuix/react";
export const rendererVersion = "0.11.0";
export function replaceContainerChildren(_a0: any, _a1: any): any { return null; }
export function requestPostPaintCallback(_a0: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.requestPostPaintCallback;
    if (typeof fn === "function") {
      return fn(_a0);
    }
  }
 return null; }
export function resetAfterCommit(container: any): void {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.resetAfterCommit;
    if (typeof fn === "function") {
      fn(container);
      return;
    }
  }
 container.renderer.flushMutations(); }
export function resetFormInstance(_a0: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.resetFormInstance;
    if (typeof fn === "function") {
      return fn(_a0);
    }
  }
 return null; }
export function resetTextContent(_a0: any): any { return null; }
export function resolveEventTimeStamp(): number {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.resolveEventTimeStamp;
    if (typeof fn === "function") {
      return fn();
    }
  }
 return Date.now(); }
export function resolveEventType(): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.resolveEventType;
    if (typeof fn === "function") {
      return fn();
    }
  }
 return null; }
export function resolveSingletonInstance(_a0: any, _a1: any, _a2: any, _a3: any, _a4: any): any { return null; }
export function resolveUpdatePriority(): number {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.resolveUpdatePriority;
    if (typeof fn === "function") {
      return fn();
    }
  }
 return currentUpdatePriority; }
export function restoreRootViewTransitionName(_a0: any): any { return null; }
export function restoreViewTransitionName(_a0: any, _a1: any): any { return null; }
export function scheduleMicrotask(fn: () => void): void { queueMicrotask(fn); }
export function scheduleTimeout(fn: () => void, delay?: number): any {
  if (activeHostConfig !== null) {
    const fn2: any = activeHostConfig.scheduleTimeout;
    if (typeof fn2 === "function") {
      return fn2(fn, delay);
    }
  }
  return setTimeout(fn, delay);
}
export function setCurrentUpdatePriority(priority: number): void {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.setCurrentUpdatePriority;
    if (typeof fn === "function") {
      fn(priority);
      return;
    }
  }
 currentUpdatePriority = priority; }
export function setFocusIfFocusable(_a0: any): any { return null; }
export function setupIntersectionObserver(_a0: any, _a1: any, _a2: any): any { return null; }
export function shouldAttemptEagerTransition(): boolean {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.shouldAttemptEagerTransition;
    if (typeof fn === "function") {
      return fn();
    }
  }
 return false; }
export function shouldDeleteUnhydratedTailInstances(_a0: any): boolean { return false; }
export function shouldSetTextContent(_a0: any, _a1: any): boolean {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.shouldSetTextContent;
    if (typeof fn === "function") {
      return fn(_a0, _a1);
    }
  }
 return false; }
export function startGestureTransition(_a0: any, _a1: any, _a2: any, _a3: any, _a4: any, _a5: any, _a6: any, _a7: any, _a8: any, _a9: any): any { return null; }
export function startSuspendingCommit(): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.startSuspendingCommit;
    if (typeof fn === "function") {
      return fn();
    }
  }
 return null; }
export function startViewTransition(_a0: any, _a1: any, _a2: any, _a3: any, _a4: any, _a5: any, _a6: any, _a7: any, _a8: any, _a9: any, _a10: any): any { return null; }
export function stopViewTransition(_a0: any): any { return null; }
export const supportsHydration = false;
export const supportsMicrotasks = true;
export const supportsMutation = true;
export const supportsPersistence = false;
export const supportsResources = false;
export const supportsSingletons = false;
export const supportsTestSelectors = false;
export function suspendInstance(_a0: any, _a1: any, _a2: any, _a3: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.suspendInstance;
    if (typeof fn === "function") {
      return fn(_a0, _a1, _a2, _a3);
    }
  }
 return null; }
export function suspendOnActiveViewTransition(_a0: any, _a1: any): any { return null; }
export function suspendResource(_a0: any, _a1: any, _a2: any, _a3: any): any { return null; }
export function trackSchedulerEvent(): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.trackSchedulerEvent;
    if (typeof fn === "function") {
      return fn();
    }
  }
 return null; }
export function unhideDehydratedBoundary(_a0: any): any { return null; }
export function unhideInstance(_a0: any, _a1: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.unhideInstance;
    if (typeof fn === "function") {
      return fn(_a0, _a1);
    }
  }
 return null; }
export function unhideTextInstance(_a0: any, _a1: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.unhideTextInstance;
    if (typeof fn === "function") {
      return fn(_a0, _a1);
    }
  }
 return null; }
export function unmountHoistable(_a0: any): any { return null; }
export function updateFragmentInstanceFiber(_a0: any, _a1: any): any { return null; }
export function validateHydratableInstance(_a0: any, _a1: any, _a2: any): boolean { return false; }
export function validateHydratableTextInstance(_a0: any, _a1: any): boolean { return false; }
export function waitForCommitToBeReady(_a0: any, _a1: any): any {  if (activeHostConfig !== null) {
    const fn: any = activeHostConfig.waitForCommitToBeReady;
    if (typeof fn === "function") {
      return fn(_a0, _a1);
    }
  }
 return null; }
export function wasInstanceInViewport(_a0: any): any { return null; }

// Bridge the runtime hostConfig passed to ReactReconciler(hostConfig) into the
// statically compiled React 19 reconciler. Without an injected config, the
// fixed-signature GPUI defaults above remain in effect.
export function configureHostConfig(config: Record<string, any>): void {
  activeHostConfig = config;
  const ctx = config.HostTransitionContext;
  if (ctx !== undefined && ctx !== null) {
    HostTransitionContext = ctx;
  }
}
