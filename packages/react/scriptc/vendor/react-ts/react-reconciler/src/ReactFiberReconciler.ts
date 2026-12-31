import type { Fiber, FiberRoot, SuspenseHydrationCallbacks, TransitionTracingCallbacks } from "./ReactInternalTypes";
import type { RootTag } from "./ReactRootTags";
import type { Container, HostConfig, PublicInstance, RendererInspectionConfig } from "./ReactFiberConfig";
import type { ReactNodeList, ReactFormState } from "shared/ReactTypes";
import type { Lane } from "./ReactFiberLane";
import type { ActivityState } from "./ReactFiberActivityComponent";
import type { SuspenseState } from "./ReactFiberSuspenseComponent";
import { findCurrentHostFiber, findCurrentHostFiberWithNoPortals } from "./ReactFiberTreeReflection";
import { get as getInstance } from "shared/ReactInstanceMap";
import { HostComponent, HostSingleton, ClassComponent, HostRoot, SuspenseComponent, ActivityComponent } from "./ReactWorkTags";
import getComponentNameFromFiber from "react-reconciler/src/getComponentNameFromFiber";
import isArray from "shared/isArray";
import { enableSchedulingProfiler } from "shared/ReactFeatureFlags";
import ReactSharedInternals from "shared/ReactSharedInternals";
import { getPublicInstance, rendererVersion, rendererPackageName, extraDevToolsConfig } from "./ReactFiberConfig";
import { findCurrentUnmaskedContext, processChildContext, emptyContextObject, isContextProvider as isLegacyContextProvider } from "./ReactFiberLegacyContext";
import { createFiberRoot } from "./ReactFiberRoot";
import { isRootDehydrated } from "./ReactFiberShellHydration";
import { injectInternals, markRenderScheduled, onScheduleRoot, injectProfilingHooks } from "./ReactFiberDevToolsHook";
import { startUpdateTimerByLane } from "./ReactProfilerTimer";
import { requestUpdateLane, scheduleUpdateOnFiber, scheduleInitialHydrationOnRoot, flushRoot, batchedUpdates, flushSyncFromReconciler, flushSyncWork, isAlreadyRendering, deferredUpdates, discreteUpdates, flushPendingEffects } from "./ReactFiberWorkLoop";
import { enqueueConcurrentRenderForLane } from "./ReactFiberConcurrentUpdates";
import { createUpdate, enqueueUpdate, entangleTransitions } from "./ReactFiberClassUpdateQueue";
import { isRendering as ReactCurrentFiberIsRendering, current as ReactCurrentFiberCurrent, runWithFiberInDEV } from "./ReactCurrentFiber";
import { StrictLegacyMode } from "./ReactTypeOfMode";
import { SyncLane, SelectiveHydrationLane, getHighestPriorityPendingLanes, higherPriorityLane, getBumpedLaneForHydrationByLane, claimNextRetryLane } from "./ReactFiberLane";
import { scheduleRefresh, scheduleRoot, setRefreshHandler } from "./ReactFiberHotReloading";
import ReactVersion from "shared/ReactVersion";
import { configureHostConfig } from "./ReactFiberConfig";
export { createPortal } from "./ReactPortal";
export { createComponentSelector, createHasPseudoClassSelector, createRoleSelector, createTestNameSelector, createTextSelector, getFindAllNodesFailureDescription, findAllNodes, findBoundingRects, focusWithin, observeVisibleRects } from "./ReactTestSelectors";
export { startHostTransition } from "./ReactFiberHooks";
export { defaultOnUncaughtError, defaultOnCaughtError, defaultOnRecoverableError } from "./ReactFiberErrorLogger";
import { getLabelForLane, TotalLanes } from "react-reconciler/src/ReactFiberLane";
import { registerDefaultIndicator } from "./ReactFiberAsyncAction";
export type OpaqueRoot = FiberRoot;
let didWarnAboutNestedUpdates;
let didWarnAboutFindNodeInStrictMode;

function getContextForSubtree(parentComponent: React.ComponentType | null | undefined): Object {
  if (!parentComponent) {
    return emptyContextObject;
  }
  const fiber = getInstance((parentComponent as { _reactInternals?: unknown; }));
  const parentContext = findCurrentUnmaskedContext((fiber as Fiber));
  if ((fiber as Record<string | symbol, unknown>).tag === ClassComponent) {
    const Component = (fiber as Record<string | symbol, unknown>).type;
    if (isLegacyContextProvider((Component as Function))) {
      return processChildContext((fiber as Fiber), Component, parentContext);
    }
  }
  return parentContext;
}
function findHostInstance(component: Object): PublicInstance | null {
  const fiber = getInstance(component);
  if (fiber === undefined) {
    if (typeof (component as Record<string | symbol, unknown>).render === "function") {
      throw new Error("Unable to find node on an unmounted component.");
    } else {
      const keys = Object.keys(component).join(",");
      throw new Error(`Argument appears to not be a ReactComponent. Keys: ${keys}`);
    }
  }
  const hostFiber = findCurrentHostFiber((fiber as Fiber));
  if (hostFiber === null) {
    return null;
  }
  return (getPublicInstance((hostFiber.stateNode as HostNode)) as HostNode | null);
}
function findHostInstanceWithWarning(component: Object, methodName: string): PublicInstance | null {
  
  return findHostInstance(component);
}
export function createContainer(containerInfo: Container, tag: RootTag, hydrationCallbacks: null | SuspenseHydrationCallbacks, isStrictMode: boolean, concurrentUpdatesByDefaultOverride: null | boolean, identifierPrefix: string, onUncaughtError: (error: unknown, errorInfo: {
  readonly componentStack?: string | null | undefined;
}) => void, onCaughtError: (error: unknown, errorInfo: {
  readonly componentStack?: string | null | undefined;
  readonly errorBoundary?: React.ComponentType | null | undefined;
}) => void, onRecoverableError: (error: unknown, errorInfo: {
  readonly componentStack?: string | null | undefined;
}) => void, onDefaultTransitionIndicator: () => void | (() => void), transitionCallbacks: null | TransitionTracingCallbacks): OpaqueRoot {
  const hydrate = false;
  const initialChildren = null;
  const root = createFiberRoot(containerInfo, hydrate, initialChildren, hydrationCallbacks, isStrictMode, identifierPrefix, null, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator, transitionCallbacks);
  registerDefaultIndicator(onDefaultTransitionIndicator);
  return root;
}
export function createHydrationContainer(initialChildren: ReactNodeList, callback: Function | null | undefined, containerInfo: Container, tag: RootTag, hydrationCallbacks: null | SuspenseHydrationCallbacks, isStrictMode: boolean, concurrentUpdatesByDefaultOverride: null | boolean, identifierPrefix: string, onUncaughtError: (error: unknown, errorInfo: {
  readonly componentStack?: string | null | undefined;
}) => void, onCaughtError: (error: unknown, errorInfo: {
  readonly componentStack?: string | null | undefined;
  readonly errorBoundary?: React.ComponentType | null | undefined;
}) => void, onRecoverableError: (error: unknown, errorInfo: {
  readonly componentStack?: string | null | undefined;
}) => void, onDefaultTransitionIndicator: () => void | (() => void), transitionCallbacks: null | TransitionTracingCallbacks, formState: ReactFormState<unknown, unknown> | null): OpaqueRoot {
  const hydrate = true;
  const root = createFiberRoot(containerInfo, hydrate, initialChildren, hydrationCallbacks, isStrictMode, identifierPrefix, formState, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator, transitionCallbacks);
  registerDefaultIndicator(onDefaultTransitionIndicator);
  root.context = getContextForSubtree(null);
  const current = root.current;
  let lane = requestUpdateLane(current);
  lane = getBumpedLaneForHydrationByLane(lane);
  const update = createUpdate(lane);
  update.callback = ((callback !== undefined && callback !== null ? callback : null as (() => unknown) | null) as (() => unknown) | null);
  enqueueUpdate(current, update, lane);
  startUpdateTimerByLane(lane, "hydrateRoot()", null);
  scheduleInitialHydrationOnRoot(root, lane);
  return root;
}
export function updateContainer(element: ReactNodeList, container: OpaqueRoot, parentComponent: React.ComponentType | null | undefined, callback: Function | null | undefined): Lane {
  const current = container.current;
  const lane = requestUpdateLane(current);
  updateContainerImpl(current, lane, element, container, parentComponent, callback);
  return lane;
}
export function updateContainerSync(element: ReactNodeList, container: OpaqueRoot, parentComponent: React.ComponentType | null | undefined, callback: Function | null | undefined): Lane {
  const current = container.current;
  updateContainerImpl(current, SyncLane, element, container, parentComponent, callback);
  return SyncLane;
}
function updateContainerImpl(rootFiber: Fiber, lane: Lane, element: ReactNodeList, container: OpaqueRoot, parentComponent: React.ComponentType | null | undefined, callback: Function | null | undefined): void {
  
  if (enableSchedulingProfiler) {
    markRenderScheduled(lane);
  }
  const context = getContextForSubtree(parentComponent);
  if (container.context === null) {
    container.context = context;
  } else {
    container.pendingContext = context;
  }
  
  const update = createUpdate(lane);
  update.payload = {
    element
  };
  callback = callback === undefined ? null : callback;
  if (callback !== null) {
    
    update.callback = (callback as () => unknown);
  }
  const root = enqueueUpdate(rootFiber, update, lane);
  if (root !== null) {
    startUpdateTimerByLane(lane, "root.render()", null);
    scheduleUpdateOnFiber(root, rootFiber, lane);
    entangleTransitions(root, rootFiber, lane);
  }
}
export { batchedUpdates, deferredUpdates, discreteUpdates, flushSyncFromReconciler, flushSyncWork, isAlreadyRendering, flushPendingEffects as flushPassiveEffects };
export function getPublicRootInstance(container: OpaqueRoot): React.ComponentType | PublicInstance | null {
  const containerFiber = container.current;
  if (!containerFiber.child) {
    return null;
  }
  switch (containerFiber.child.tag) {
    case HostSingleton:
    case HostComponent:
      return (getPublicInstance((containerFiber.child.stateNode as HostNode)) as HostNode | ComponentType | null);
    default:
      return (containerFiber.child.stateNode as HostNode | ComponentType | null);
  }
}
export function attemptSynchronousHydration(fiber: Fiber): void {
  switch (fiber.tag) {
    case HostRoot:
      {
        const root: FiberRoot = (fiber.stateNode as FiberRoot);
        if (isRootDehydrated(root)) {
          const lanes = getHighestPriorityPendingLanes(root);
          flushRoot(root, lanes);
        }
        break;
      }
    case ActivityComponent:
    case SuspenseComponent:
      {
        const root = enqueueConcurrentRenderForLane(fiber, SyncLane);
        if (root !== null) {
          scheduleUpdateOnFiber(root, fiber, SyncLane);
        }
        flushSyncWork();
        const retryLane = SyncLane;
        markRetryLaneIfNotHydrated(fiber, retryLane);
        break;
      }
  }
}
function markRetryLaneImpl(fiber: Fiber, retryLane: Lane) {
  const suspenseState: null | SuspenseState | ActivityState = (fiber.memoizedState as SuspenseState | ActivityState | null);
  if (suspenseState !== null && suspenseState.dehydrated !== null) {
    suspenseState.retryLane = higherPriorityLane(suspenseState.retryLane, retryLane);
  }
}
function markRetryLaneIfNotHydrated(fiber: Fiber, retryLane: Lane) {
  markRetryLaneImpl(fiber, retryLane);
  const alternate = fiber.alternate;
  if (alternate) {
    markRetryLaneImpl(alternate, retryLane);
  }
}
export function attemptContinuousHydration(fiber: Fiber): void {
  if (fiber.tag !== SuspenseComponent && fiber.tag !== ActivityComponent) {
    return;
  }
  const lane = SelectiveHydrationLane;
  const root = enqueueConcurrentRenderForLane(fiber, lane);
  if (root !== null) {
    scheduleUpdateOnFiber(root, fiber, lane);
  }
  markRetryLaneIfNotHydrated(fiber, lane);
}
export function attemptHydrationAtCurrentPriority(fiber: Fiber): void {
  if (fiber.tag !== SuspenseComponent && fiber.tag !== ActivityComponent) {
    return;
  }
  let lane = requestUpdateLane(fiber);
  lane = getBumpedLaneForHydrationByLane(lane);
  const root = enqueueConcurrentRenderForLane(fiber, lane);
  if (root !== null) {
    scheduleUpdateOnFiber(root, fiber, lane);
  }
  markRetryLaneIfNotHydrated(fiber, lane);
}
export { findHostInstance };
export { findHostInstanceWithWarning };
export function findHostInstanceWithNoPortals(fiber: Fiber): PublicInstance | null {
  const hostFiber = findCurrentHostFiberWithNoPortals(fiber);
  if (hostFiber === null) {
    return null;
  }
  return (getPublicInstance((hostFiber.stateNode as HostNode)) as HostNode | null);
}
let shouldErrorImpl: (arg0: Fiber) => boolean | null | undefined = fiber => null;
export function shouldError(fiber: Fiber): boolean | null | undefined {
  return shouldErrorImpl(fiber);
}
let shouldSuspendImpl = (fiber: Fiber) => false;
export function shouldSuspend(fiber: Fiber): boolean {
  return shouldSuspendImpl(fiber);
}
let overrideHookState: unknown = null;
let overrideHookStateDeletePath: unknown = null;
let overrideHookStateRenamePath: unknown = null;
let overrideProps: unknown = null;
let overridePropsDeletePath: unknown = null;
let overridePropsRenamePath: unknown = null;
let scheduleUpdate: unknown = null;
let scheduleRetry: unknown = null;
let setErrorHandler: unknown = null;
let setSuspenseHandler: unknown = null;

function getCurrentFiberForDevTools() {
  return ReactCurrentFiberCurrent;
}
function getLaneLabelMap(): Map<Lane, string> | null {
  if (enableSchedulingProfiler) {
    const map: Map<Lane, string> = new Map();
    let lane = 1;
    for (let index = 0; index < TotalLanes; index++) {
      const label = getLabelForLane(lane) as unknown as string;
      map.set(lane, label);
      lane *= 2;
    }
    return map;
  } else {
    return null;
  }
}
export function injectIntoDevTools(): boolean {
  const internals: Object = {
    bundleType: (0),
    version: rendererVersion,
    rendererPackageName: rendererPackageName,
    currentDispatcherRef: ReactSharedInternals,
    reconcilerVersion: ReactVersion
  };
  if (extraDevToolsConfig !== null) {
    (internals as Record<string | symbol, unknown>).rendererConfig = extraDevToolsConfig as RendererInspectionConfig;
  }
  
  if (enableSchedulingProfiler) {
    (internals as Record<string | symbol, unknown>).getLaneLabelMap = getLaneLabelMap;
    (internals as Record<string | symbol, unknown>).injectProfilingHooks = injectProfilingHooks;
  }
  return injectInternals(internals);
}
// GPUI renderer entry: inject the @ts-pan/react hostConfig (mutation protocol
// backed by NativeRenderer -> Rust GPUI retained tree) into the statically
// compiled React 19 reconciler, and expose the reconciler API.
export type PanReconciler = {
  createContainer: typeof createContainer;
  updateContainer: typeof updateContainer;
  flushSync: typeof flushSyncFromReconciler;
  injectIntoDevTools: typeof injectIntoDevTools;
};
export default function ReactReconciler(hostConfig: Record<string, unknown>): PanReconciler {
  configureHostConfig((hostConfig as unknown as HostConfig as Record<string, unknown>));
  return {
    createContainer,
    updateContainer,
    flushSync: flushSyncFromReconciler,
    injectIntoDevTools,
  };
}
