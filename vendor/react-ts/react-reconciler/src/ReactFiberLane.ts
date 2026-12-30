// @ts-nocheck
import type { Fiber, FiberRoot, LaneStorage } from "./ReactInternalTypes";
import type { Transition } from "react/src/ReactStartTransition";
import type { ConcurrentUpdate } from "./ReactFiberConcurrentUpdates";
export type Lanes = number;
export type Lane = number;
export type LaneMap<T> = Array<T>;
import { enableRetryLaneExpiration, enableSchedulingProfiler, enableTransitionTracing, enableUpdaterTracking, syncLaneExpirationMs, transitionLaneExpirationMs, retryLaneExpirationMs, enableDefaultTransitionIndicator, enableGestureTransition, disableClientCache } from "shared/ReactFeatureFlags";
import { isDevToolsPresent } from "./ReactFiberDevToolsHook";
import { clz32 } from "./clz32";
export const TotalLanes = 31;
export const NoLanes: Lanes = 0;
export const NoLane: Lane = 0;
export const SyncHydrationLane: Lane = 1;
export const SyncLane: Lane = 2;
export const SyncLaneIndex: number = 1;
export const InputContinuousHydrationLane: Lane = 4;
export const InputContinuousLane: Lane = 8;
export const DefaultHydrationLane: Lane = 16;
export const DefaultLane: Lane = 32;
export const SyncUpdateLanes: Lane = SyncLane | InputContinuousLane | DefaultLane;
export const GestureLane: Lane = 64;
const TransitionHydrationLane: Lane = 128;
const TransitionLanes: Lanes = 4194048;
const TransitionLane1: Lane = 256;
const TransitionLane2: Lane = 512;
const TransitionLane3: Lane = 1024;
const TransitionLane4: Lane = 2048;
const TransitionLane5: Lane = 4096;
const TransitionLane6: Lane = 8192;
const TransitionLane7: Lane = 16384;
const TransitionLane8: Lane = 32768;
const TransitionLane9: Lane = 65536;
const TransitionLane10: Lane = 131072;
const TransitionLane11: Lane = 262144;
const TransitionLane12: Lane = 524288;
const TransitionLane13: Lane = 1048576;
const TransitionLane14: Lane = 2097152;
export const SomeTransitionLane: Lane = TransitionLane1;
const TransitionUpdateLanes = TransitionLane1 | TransitionLane2 | TransitionLane3 | TransitionLane4 | TransitionLane5 | TransitionLane6 | TransitionLane7 | TransitionLane8 | TransitionLane9 | TransitionLane10;
const TransitionDeferredLanes = TransitionLane11 | TransitionLane12 | TransitionLane13 | TransitionLane14;
export const RetryLanes: Lanes = 62914560;
const RetryLane1: Lane = 4194304;
const RetryLane2: Lane = 8388608;
const RetryLane3: Lane = 16777216;
const RetryLane4: Lane = 33554432;
export const SomeRetryLane: Lane = RetryLane1;
export const SelectiveHydrationLane: Lane = 67108864;
const NonIdleLanes: Lanes = 134217727;
export const IdleHydrationLane: Lane = 134217728;
export const IdleLane: Lane = 268435456;
export const OffscreenLane: Lane = 536870912;
export const DeferredLane: Lane = 1073741824;
export const UpdateLanes: Lanes = SyncLane | InputContinuousLane | DefaultLane | TransitionUpdateLanes;
export const HydrationLanes = SyncHydrationLane | InputContinuousHydrationLane | DefaultHydrationLane | TransitionHydrationLane | SelectiveHydrationLane | IdleHydrationLane;
export function getLabelForLane(lane: Lane): string | void {
  if (enableSchedulingProfiler) {
    if (lane & SyncHydrationLane) {
      return "SyncHydrationLane";
    }
    if (lane & SyncLane) {
      return "Sync";
    }
    if (lane & InputContinuousHydrationLane) {
      return "InputContinuousHydration";
    }
    if (lane & InputContinuousLane) {
      return "InputContinuous";
    }
    if (lane & DefaultHydrationLane) {
      return "DefaultHydration";
    }
    if (lane & DefaultLane) {
      return "Default";
    }
    if (lane & TransitionHydrationLane) {
      return "TransitionHydration";
    }
    if (lane & TransitionLanes) {
      return "Transition";
    }
    if (lane & RetryLanes) {
      return "Retry";
    }
    if (lane & SelectiveHydrationLane) {
      return "SelectiveHydration";
    }
    if (lane & IdleHydrationLane) {
      return "IdleHydration";
    }
    if (lane & IdleLane) {
      return "Idle";
    }
    if (lane & OffscreenLane) {
      return "Offscreen";
    }
    if (lane & DeferredLane) {
      return "Deferred";
    }
  }
}
export const NoTimestamp = -1;
let nextTransitionUpdateLane: Lane = TransitionLane1;
let nextTransitionDeferredLane: Lane = TransitionLane11;
let nextRetryLane: Lane = RetryLane1;
function getHighestPriorityLanes(lanes: Lanes | Lane): Lanes {
  const pendingSyncLanes = lanes & SyncUpdateLanes;
  if (pendingSyncLanes !== 0) {
    return pendingSyncLanes;
  }
  switch (getHighestPriorityLane(lanes)) {
    case SyncHydrationLane:
      return SyncHydrationLane;
    case SyncLane:
      return SyncLane;
    case InputContinuousHydrationLane:
      return InputContinuousHydrationLane;
    case InputContinuousLane:
      return InputContinuousLane;
    case DefaultHydrationLane:
      return DefaultHydrationLane;
    case DefaultLane:
      return DefaultLane;
    case GestureLane:
      return GestureLane;
    case TransitionHydrationLane:
      return TransitionHydrationLane;
    case TransitionLane1:
    case TransitionLane2:
    case TransitionLane3:
    case TransitionLane4:
    case TransitionLane5:
    case TransitionLane6:
    case TransitionLane7:
    case TransitionLane8:
    case TransitionLane9:
    case TransitionLane10:
      return getHighestPriorityLane(lanes);
    case TransitionLane11:
    case TransitionLane12:
    case TransitionLane13:
    case TransitionLane14:
      return lanes & TransitionDeferredLanes;
    case RetryLane1:
    case RetryLane2:
    case RetryLane3:
    case RetryLane4:
      return lanes & RetryLanes;
    case SelectiveHydrationLane:
      return SelectiveHydrationLane;
    case IdleHydrationLane:
      return IdleHydrationLane;
    case IdleLane:
      return IdleLane;
    case OffscreenLane:
      return OffscreenLane;
    case DeferredLane:
      return NoLanes;
    default:
      if (__DEV__) {
        console.error("Should have found matching lanes. This is a bug in React.");
      }
      return lanes;
  }
}
export function getNextLanes(root: FiberRoot, wipLanes: Lanes, rootHasPendingCommit: boolean): Lanes {
  const pendingLanes = root.pendingLanes;
  if (pendingLanes === NoLanes) {
    return NoLanes;
  }
  let nextLanes: Lanes = NoLanes;
  const suspendedLanes = root.suspendedLanes;
  const pingedLanes = root.pingedLanes;
  const warmLanes = root.warmLanes;
  const nonIdlePendingLanes = pendingLanes & NonIdleLanes;
  if (nonIdlePendingLanes !== NoLanes) {
    const nonIdleUnblockedLanes = nonIdlePendingLanes & ~suspendedLanes;
    if (nonIdleUnblockedLanes !== NoLanes) {
      nextLanes = getHighestPriorityLanes(nonIdleUnblockedLanes);
    } else {
      const nonIdlePingedLanes = nonIdlePendingLanes & pingedLanes;
      if (nonIdlePingedLanes !== NoLanes) {
        nextLanes = getHighestPriorityLanes(nonIdlePingedLanes);
      } else {
        if (!rootHasPendingCommit) {
          const lanesToPrewarm = nonIdlePendingLanes & ~warmLanes;
          if (lanesToPrewarm !== NoLanes) {
            nextLanes = getHighestPriorityLanes(lanesToPrewarm);
          }
        }
      }
    }
  } else {
    const unblockedLanes = pendingLanes & ~suspendedLanes;
    if (unblockedLanes !== NoLanes) {
      nextLanes = getHighestPriorityLanes(unblockedLanes);
    } else {
      if (pingedLanes !== NoLanes) {
        nextLanes = getHighestPriorityLanes(pingedLanes);
      } else {
        if (!rootHasPendingCommit) {
          const lanesToPrewarm = pendingLanes & ~warmLanes;
          if (lanesToPrewarm !== NoLanes) {
            nextLanes = getHighestPriorityLanes(lanesToPrewarm);
          }
        }
      }
    }
  }
  if (nextLanes === NoLanes) {
    return NoLanes;
  }
  if (wipLanes !== NoLanes && wipLanes !== nextLanes && (wipLanes & suspendedLanes) === NoLanes) {
    const nextLane = getHighestPriorityLane(nextLanes);
    const wipLane = getHighestPriorityLane(wipLanes);
    if (nextLane >= wipLane || nextLane === DefaultLane && (wipLane & TransitionLanes) !== NoLanes) {
      return wipLanes;
    }
  }
  return nextLanes;
}
export function getNextLanesToFlushSync(root: FiberRoot, extraLanesToForceSync: Lane | Lanes): Lanes {
  const lanesToFlush = SyncUpdateLanes | extraLanesToForceSync;
  const pendingLanes = root.pendingLanes;
  if (pendingLanes === NoLanes) {
    return NoLanes;
  }
  const suspendedLanes = root.suspendedLanes;
  const pingedLanes = root.pingedLanes;
  const unblockedLanes = pendingLanes & ~(suspendedLanes & ~pingedLanes);
  const unblockedLanesWithMatchingPriority = unblockedLanes & getLanesOfEqualOrHigherPriority(lanesToFlush);
  if (unblockedLanesWithMatchingPriority & HydrationLanes) {
    return unblockedLanesWithMatchingPriority & HydrationLanes | SyncHydrationLane;
  }
  if (unblockedLanesWithMatchingPriority) {
    return unblockedLanesWithMatchingPriority | SyncLane;
  }
  return NoLanes;
}
export function checkIfRootIsPrerendering(root: FiberRoot, renderLanes: Lanes): boolean {
  const pendingLanes = root.pendingLanes;
  const suspendedLanes = root.suspendedLanes;
  const pingedLanes = root.pingedLanes;
  const unblockedLanes = pendingLanes & ~(suspendedLanes & ~pingedLanes);
  return (unblockedLanes & renderLanes) === 0;
}
export function getEntangledLanes(root: FiberRoot, renderLanes: Lanes): Lanes {
  let entangledLanes = renderLanes;
  if ((entangledLanes & InputContinuousLane) !== NoLanes) {
    entangledLanes |= entangledLanes & DefaultLane;
  }
  const allEntangledLanes = root.entangledLanes;
  if (allEntangledLanes !== NoLanes) {
    const entanglements = root.entanglements;
    let lanes = entangledLanes & allEntangledLanes;
    while (lanes > 0) {
      const index = pickArbitraryLaneIndex(lanes);
      const lane = 1 << index;
      entangledLanes |= entanglements[index];
      lanes &= ~lane;
    }
  }
  return entangledLanes;
}
function computeExpirationTime(lane: Lane, currentTime: number) {
  switch (lane) {
    case SyncHydrationLane:
    case SyncLane:
    case InputContinuousHydrationLane:
    case InputContinuousLane:
    case GestureLane:
      return currentTime + syncLaneExpirationMs;
    case DefaultHydrationLane:
    case DefaultLane:
    case TransitionHydrationLane:
    case TransitionLane1:
    case TransitionLane2:
    case TransitionLane3:
    case TransitionLane4:
    case TransitionLane5:
    case TransitionLane6:
    case TransitionLane7:
    case TransitionLane8:
    case TransitionLane9:
    case TransitionLane10:
    case TransitionLane11:
    case TransitionLane12:
    case TransitionLane13:
    case TransitionLane14:
      return currentTime + transitionLaneExpirationMs;
    case RetryLane1:
    case RetryLane2:
    case RetryLane3:
    case RetryLane4:
      return enableRetryLaneExpiration ? currentTime + retryLaneExpirationMs : NoTimestamp;
    case SelectiveHydrationLane:
    case IdleHydrationLane:
    case IdleLane:
    case OffscreenLane:
    case DeferredLane:
      return NoTimestamp;
    default:
      if (__DEV__) {
        console.error("Should have found matching lanes. This is a bug in React.");
      }
      return NoTimestamp;
  }
}
export function markStarvedLanesAsExpired(root: FiberRoot, currentTime: number): void {
  const pendingLanes = root.pendingLanes;
  const suspendedLanes = root.suspendedLanes;
  const pingedLanes = root.pingedLanes;
  const expirationTimes = root.expirationTimes;
  let lanes = enableRetryLaneExpiration ? pendingLanes : pendingLanes & ~RetryLanes;
  while (lanes > 0) {
    const index = pickArbitraryLaneIndex(lanes);
    const lane = 1 << index;
    const expirationTime = expirationTimes[index];
    if (expirationTime === NoTimestamp) {
      if ((lane & suspendedLanes) === NoLanes || (lane & pingedLanes) !== NoLanes) {
        expirationTimes[index] = computeExpirationTime(lane, currentTime);
      }
    } else if (expirationTime <= currentTime) {
      root.expiredLanes |= lane;
    }
    lanes &= ~lane;
  }
}
export function getHighestPriorityPendingLanes(root: FiberRoot): Lanes {
  return getHighestPriorityLanes(root.pendingLanes);
}
export function getLanesToRetrySynchronouslyOnError(root: FiberRoot, originallyAttemptedLanes: Lanes): Lanes {
  if (root.errorRecoveryDisabledLanes & originallyAttemptedLanes) {
    return NoLanes;
  }
  const everythingButOffscreen = root.pendingLanes & ~OffscreenLane;
  if (everythingButOffscreen !== NoLanes) {
    return everythingButOffscreen;
  }
  if (everythingButOffscreen & OffscreenLane) {
    return OffscreenLane;
  }
  return NoLanes;
}
export function includesSyncLane(lanes: Lanes): boolean {
  return (lanes & (SyncLane | SyncHydrationLane)) !== NoLanes;
}
export function includesNonIdleWork(lanes: Lanes): boolean {
  return (lanes & NonIdleLanes) !== NoLanes;
}
export function includesOnlyRetries(lanes: Lanes): boolean {
  return (lanes & RetryLanes) === lanes;
}
export function includesOnlyNonUrgentLanes(lanes: Lanes): boolean {
  const UrgentLanes = SyncLane | InputContinuousLane | DefaultLane | GestureLane;
  return (lanes & UrgentLanes) === NoLanes;
}
export function includesOnlyTransitions(lanes: Lanes): boolean {
  return (lanes & TransitionLanes) === lanes;
}
export function includesTransitionLane(lanes: Lanes): boolean {
  return (lanes & TransitionLanes) !== NoLanes;
}
export function includesRetryLane(lanes: Lanes): boolean {
  return (lanes & RetryLanes) !== NoLanes;
}
export function includesIdleGroupLanes(lanes: Lanes): boolean {
  return (lanes & (SelectiveHydrationLane | IdleHydrationLane | IdleLane | OffscreenLane | DeferredLane)) !== NoLanes;
}
export function includesOnlyHydrationLanes(lanes: Lanes): boolean {
  return (lanes & HydrationLanes) === lanes;
}
export function includesOnlyOffscreenLanes(lanes: Lanes): boolean {
  return (lanes & OffscreenLane) === lanes;
}
export function includesOnlyHydrationOrOffscreenLanes(lanes: Lanes): boolean {
  return (lanes & (HydrationLanes | OffscreenLane)) === lanes;
}
export function includesOnlyViewTransitionEligibleLanes(lanes: Lanes): boolean {
  return (lanes & (TransitionLanes | RetryLanes | IdleLane)) === lanes;
}
export function includesOnlySuspenseyCommitEligibleLanes(lanes: Lanes): boolean {
  return (lanes & (TransitionLanes | RetryLanes | IdleLane | GestureLane)) === lanes;
}
export function includesLoadingIndicatorLanes(lanes: Lanes): boolean {
  return (lanes & (SyncLane | DefaultLane)) !== NoLanes;
}
export function includesBlockingLane(lanes: Lanes): boolean {
  const SyncDefaultLanes = SyncHydrationLane | SyncLane | InputContinuousHydrationLane | InputContinuousLane | DefaultHydrationLane | DefaultLane | GestureLane;
  return (lanes & SyncDefaultLanes) !== NoLanes;
}
export function includesExpiredLane(root: FiberRoot, lanes: Lanes): boolean {
  return (lanes & root.expiredLanes) !== NoLanes;
}
export function isBlockingLane(lane: Lane): boolean {
  const SyncDefaultLanes = SyncHydrationLane | SyncLane | InputContinuousHydrationLane | InputContinuousLane | DefaultHydrationLane | DefaultLane | GestureLane;
  return (lane & SyncDefaultLanes) !== NoLanes;
}
export function isTransitionLane(lane: Lane): boolean {
  return (lane & TransitionLanes) !== NoLanes;
}
export function isGestureRender(lanes: Lanes): boolean {
  if (!enableGestureTransition) {
    return false;
  }
  return lanes === GestureLane;
}
export function peekNextTransitionUpdateLane(): Lane {
  return nextTransitionUpdateLane;
}
export function claimNextTransitionUpdateLane(): Lane {
  const lane = nextTransitionUpdateLane;
  nextTransitionUpdateLane <<= 1;
  if ((nextTransitionUpdateLane & TransitionUpdateLanes) === NoLanes) {
    nextTransitionUpdateLane = TransitionLane1;
  }
  return lane;
}
export function claimNextTransitionDeferredLane(): Lane {
  const lane = nextTransitionDeferredLane;
  nextTransitionDeferredLane <<= 1;
  if ((nextTransitionDeferredLane & TransitionDeferredLanes) === NoLanes) {
    nextTransitionDeferredLane = TransitionLane11;
  }
  return lane;
}
export function claimNextRetryLane(): Lane {
  const lane = nextRetryLane;
  nextRetryLane <<= 1;
  if ((nextRetryLane & RetryLanes) === NoLanes) {
    nextRetryLane = RetryLane1;
  }
  return lane;
}
export function getHighestPriorityLane(lanes: Lanes): Lane {
  return lanes & -lanes;
}
function getLanesOfEqualOrHigherPriority(lanes: Lane | Lanes): Lanes {
  const lowestPriorityLaneIndex = 31 - clz32(lanes);
  return (1 << lowestPriorityLaneIndex + 1) - 1;
}
export function pickArbitraryLane(lanes: Lanes): Lane {
  return getHighestPriorityLane(lanes);
}
export function pickArbitraryLaneIndex(lanes: Lanes): number {
  return 31 - clz32(lanes);
}
function laneToIndex(lane: Lane) {
  return pickArbitraryLaneIndex(lane);
}
export function includesSomeLane(a: Lanes | Lane, b: Lanes | Lane): boolean {
  return (a & b) !== NoLanes;
}
export function isSubsetOfLanes(set: Lanes, subset: Lanes | Lane): boolean {
  return (set & subset) === subset;
}
export function mergeLanes(a: Lanes | Lane, b: Lanes | Lane): Lanes {
  return a | b;
}
export function removeLanes(set: Lanes, subset: Lanes | Lane): Lanes {
  return set & ~subset;
}
export function intersectLanes(a: Lanes | Lane, b: Lanes | Lane): Lanes {
  return a & b;
}
export function laneToLanes(lane: Lane): Lanes {
  return lane;
}
export function higherPriorityLane(a: Lane, b: Lane): Lane {
  return a !== NoLane && a < b ? a : b;
}
export function createLaneMap<T>(initial: T): LaneMap<T> {
  const laneMap = [];
  for (let i = 0; i < TotalLanes; i++) {
    laneMap.push(initial);
  }
  return laneMap;
}
type LaneInstance = {
  holds: number;
  storage: LaneStorage | null;
};
const laneInstances: LaneMap<LaneInstance | null> = createLaneMap(null);
let lanesWithStorage = NoLanes;
function holdLane(index: number): LaneInstance {
  const lane = laneInstances[index];
  if (lane !== null) {
    lane.holds++;
    return lane;
  }
  const instance: LaneInstance = {
    holds: 1,
    storage: null
  };
  laneInstances[index] = instance;
  return instance;
}
function releaseLane(index: number): void {
  const lane = laneInstances[index];
  if (lane !== null && --lane.holds === 0) {
    laneInstances[index] = null;
    lanesWithStorage &= ~(1 << index);
  }
}
function holdRootLanes(root: FiberRoot, lanes: Lanes): void {
  if (disableClientCache) return;
  lanes &= ~root.pendingLanes;
  while (lanes !== NoLanes) {
    const index = pickArbitraryLaneIndex(lanes);
    lanes &= ~(1 << index);
    holdLane(index);
  }
}
function releaseRootLane(index: number): void {
  if (disableClientCache) return;
  releaseLane(index);
}
export function holdLanes(lanes: Lanes): void {
  if (disableClientCache) return;
  while (lanes !== NoLanes) {
    const index = pickArbitraryLaneIndex(lanes);
    lanes &= ~(1 << index);
    holdLane(index);
  }
}
export function releaseLanes(lanes: Lanes): void {
  if (disableClientCache) return;
  while (lanes !== NoLanes) {
    const index = pickArbitraryLaneIndex(lanes);
    lanes &= ~(1 << index);
    releaseLane(index);
  }
}
export function getLanesWithStorage(): Lanes {
  return lanesWithStorage;
}
export function peekLaneStorage(index: number): LaneStorage | null {
  const lane = laneInstances[index];
  return lane === null ? null : lane.storage;
}
export function getLaneStorage(index: number): LaneStorage {
  const lane: LaneInstance = laneInstances[index] as any;
  if (lane.storage === null) {
    lane.storage = new WeakMap();
    lanesWithStorage |= 1 << index;
  }
  return lane.storage;
}
export function markRootUpdated(root: FiberRoot, updateLane: Lane) {
  holdRootLanes(root, updateLane);
  root.pendingLanes |= updateLane;
  if (enableDefaultTransitionIndicator) {
    root.indicatorLanes |= updateLane & TransitionLanes;
  }
  if (updateLane !== IdleLane) {
    root.suspendedLanes = NoLanes;
    root.pingedLanes = NoLanes;
    root.warmLanes = NoLanes;
  }
}
export function markRootSuspended(root: FiberRoot, suspendedLanes: Lanes, prewarmedLanes: Lanes, spawnedLane: Lane, didAttemptEntireTree: boolean) {
  root.suspendedLanes |= suspendedLanes;
  root.pingedLanes &= ~suspendedLanes;
  if (didAttemptEntireTree) {
    root.warmLanes |= suspendedLanes | prewarmedLanes;
  } else {}
  const expirationTimes = root.expirationTimes;
  let lanes = suspendedLanes;
  while (lanes > 0) {
    const index = pickArbitraryLaneIndex(lanes);
    const lane = 1 << index;
    expirationTimes[index] = NoTimestamp;
    lanes &= ~lane;
  }
  if (spawnedLane !== NoLane && includesSomeLane(suspendedLanes, UpdateLanes)) {
    markSpawnedDeferredLane(root, spawnedLane, suspendedLanes);
  }
}
export function markRootPinged(root: FiberRoot, pingedLanes: Lanes) {
  root.pingedLanes |= root.suspendedLanes & pingedLanes;
  root.warmLanes &= ~pingedLanes;
}
export function markRootGestureFinished(root: FiberRoot) {
  if ((root.pendingLanes & GestureLane) !== NoLanes) {
    root.pendingLanes &= ~GestureLane;
    releaseRootLane(pickArbitraryLaneIndex(GestureLane));
  }
}
export function markRootFinished(root: FiberRoot, finishedLanes: Lanes, finishedEntangledLanes: Lanes, remainingLanes: Lanes, spawnedLane: Lane, updatedLanes: Lanes, suspendedRetryLanes: Lanes) {
  const previouslyPendingLanes = root.pendingLanes;
  const noLongerPendingLanes = previouslyPendingLanes & ~remainingLanes;
  holdRootLanes(root, remainingLanes);
  root.pendingLanes = remainingLanes;
  root.suspendedLanes = NoLanes;
  root.pingedLanes = NoLanes;
  root.warmLanes = NoLanes;
  if (enableDefaultTransitionIndicator) {
    root.indicatorLanes &= remainingLanes;
  }
  root.expiredLanes &= remainingLanes;
  root.entangledLanes &= remainingLanes;
  root.errorRecoveryDisabledLanes &= remainingLanes;
  root.shellSuspendCounter = 0;
  const entanglements = root.entanglements;
  const expirationTimes = root.expirationTimes;
  const hiddenUpdates = root.hiddenUpdates;
  let lanes = noLongerPendingLanes | finishedEntangledLanes;
  while (lanes > 0) {
    const index = pickArbitraryLaneIndex(lanes);
    const lane = 1 << index;
    if ((noLongerPendingLanes & lane) !== NoLanes) {
      releaseRootLane(index);
      entanglements[index] = NoLanes;
      expirationTimes[index] = NoTimestamp;
    }
    const hiddenUpdatesForLane = hiddenUpdates[index];
    if (hiddenUpdatesForLane !== null) {
      hiddenUpdates[index] = null;
      for (let i = 0; i < hiddenUpdatesForLane.length; i++) {
        const update = hiddenUpdatesForLane[i];
        if (update !== null) {
          update.lane &= ~OffscreenLane;
        }
      }
    }
    lanes &= ~lane;
  }
  if (spawnedLane !== NoLane) {
    markSpawnedDeferredLane(root, spawnedLane, NoLanes);
  }
  if (suspendedRetryLanes !== NoLanes && updatedLanes === NoLanes) {
    const freshlySpawnedRetryLanes = suspendedRetryLanes & ~(previouslyPendingLanes & ~finishedLanes);
    root.suspendedLanes |= freshlySpawnedRetryLanes;
  }
}
function markSpawnedDeferredLane(root: FiberRoot, spawnedLane: Lane, entangledLanes: Lanes) {
  holdRootLanes(root, spawnedLane);
  root.pendingLanes |= spawnedLane;
  root.suspendedLanes &= ~spawnedLane;
  const spawnedLaneIndex = laneToIndex(spawnedLane);
  root.entangledLanes |= spawnedLane;
  root.entanglements[spawnedLaneIndex] = root.entanglements[spawnedLaneIndex] | (DeferredLane | entangledLanes & UpdateLanes);
}
export function markRootEntangled(root: FiberRoot, entangledLanes: Lanes) {
  const entanglements = root.entanglements;
  let lanes = entangledLanes;
  while (lanes) {
    const index = pickArbitraryLaneIndex(lanes);
    const lane = 1 << index;
    entangledLanes |= entanglements[index] & root.pendingLanes;
    lanes &= ~lane;
  }
  const rootEntangledLanes = root.entangledLanes |= entangledLanes;
  lanes = rootEntangledLanes;
  while (lanes) {
    const index = pickArbitraryLaneIndex(lanes);
    const lane = 1 << index;
    if (lane & entangledLanes | entanglements[index] & entangledLanes) {
      entanglements[index] |= entangledLanes;
    }
    lanes &= ~lane;
  }
}
export function upgradePendingLanesToSync(root: FiberRoot, lanesToUpgrade: Lanes) {
  holdRootLanes(root, SyncLane);
  root.pendingLanes |= SyncLane;
  root.entangledLanes |= SyncLane;
  let lanes = lanesToUpgrade;
  while (lanes) {
    const index = pickArbitraryLaneIndex(lanes);
    const lane = 1 << index;
    root.entanglements[SyncLaneIndex] |= lane;
    lanes &= ~lane;
  }
}
export function markHiddenUpdate(root: FiberRoot, update: ConcurrentUpdate, lane: Lane) {
  const index = laneToIndex(lane);
  const hiddenUpdates = root.hiddenUpdates;
  const hiddenUpdatesForLane = hiddenUpdates[index];
  if (hiddenUpdatesForLane === null) {
    hiddenUpdates[index] = [update];
  } else {
    hiddenUpdatesForLane.push(update);
  }
  update.lane = lane | OffscreenLane;
}
export function getLanesWithHiddenUpdates(root: FiberRoot, lanes: Lanes): Lanes {
  const hiddenUpdates = root.hiddenUpdates;
  let lanesWithHiddenUpdates = NoLanes;
  while (lanes > 0) {
    const index = pickArbitraryLaneIndex(lanes);
    const lane = 1 << index;
    if (hiddenUpdates[index] !== null) {
      lanesWithHiddenUpdates |= lane;
    }
    lanes &= ~lane;
  }
  return lanesWithHiddenUpdates;
}
export function getBumpedLaneForHydration(root: FiberRoot, renderLanes: Lanes): Lane {
  const renderLane = getHighestPriorityLane(renderLanes);
  const bumpedLane = (renderLane & SyncUpdateLanes) !== NoLane ? SyncHydrationLane : getBumpedLaneForHydrationByLane(renderLane);
  if ((bumpedLane & (root.suspendedLanes | renderLanes)) !== NoLane) {
    return NoLane;
  }
  return bumpedLane;
}
export function getBumpedLaneForHydrationByLane(lane: Lane): Lane {
  switch (lane) {
    case SyncLane:
      lane = SyncHydrationLane;
      break;
    case InputContinuousLane:
      lane = InputContinuousHydrationLane;
      break;
    case DefaultLane:
      lane = DefaultHydrationLane;
      break;
    case TransitionLane1:
    case TransitionLane2:
    case TransitionLane3:
    case TransitionLane4:
    case TransitionLane5:
    case TransitionLane6:
    case TransitionLane7:
    case TransitionLane8:
    case TransitionLane9:
    case TransitionLane10:
    case TransitionLane11:
    case TransitionLane12:
    case TransitionLane13:
    case TransitionLane14:
    case RetryLane1:
    case RetryLane2:
    case RetryLane3:
    case RetryLane4:
      lane = TransitionHydrationLane;
      break;
    case IdleLane:
      lane = IdleHydrationLane;
      break;
    default:
      lane = NoLane;
      break;
  }
  return lane;
}
export function addFiberToLanesMap(root: FiberRoot, fiber: Fiber, lanes: Lanes | Lane) {
  if (!enableUpdaterTracking) {
    return;
  }
  if (!isDevToolsPresent) {
    return;
  }
  const pendingUpdatersLaneMap = root.pendingUpdatersLaneMap;
  while (lanes > 0) {
    const index = laneToIndex(lanes);
    const lane = 1 << index;
    const updaters = pendingUpdatersLaneMap[index];
    updaters.add(fiber);
    lanes &= ~lane;
  }
}
export function movePendingFibersToMemoized(root: FiberRoot, lanes: Lanes) {
  if (!enableUpdaterTracking) {
    return;
  }
  if (!isDevToolsPresent) {
    return;
  }
  const pendingUpdatersLaneMap = root.pendingUpdatersLaneMap;
  const memoizedUpdaters = root.memoizedUpdaters;
  while (lanes > 0) {
    const index = laneToIndex(lanes);
    const lane = 1 << index;
    const updaters = pendingUpdatersLaneMap[index];
    if (updaters.size > 0) {
      updaters.forEach(fiber => {
        const alternate = fiber.alternate;
        if (alternate === null || !memoizedUpdaters.has(alternate)) {
          memoizedUpdaters.add(fiber);
        }
      });
      updaters.clear();
    }
    lanes &= ~lane;
  }
}
export function addTransitionToLanesMap(root: FiberRoot, transition: Transition, lane: Lane) {
  if (enableTransitionTracing) {
    const transitionLanesMap = root.transitionLanes;
    const index = laneToIndex(lane);
    let transitions = transitionLanesMap[index];
    if (transitions === null) {
      transitions = new Set();
    }
    transitions.add(transition);
    transitionLanesMap[index] = transitions;
  }
}
export function getTransitionsForLanes(root: FiberRoot, lanes: Lane | Lanes): Array<Transition> | null {
  if (!enableTransitionTracing) {
    return null;
  }
  const transitionsForLanes = [];
  while (lanes > 0) {
    const index = laneToIndex(lanes);
    const lane = 1 << index;
    const transitions = root.transitionLanes[index];
    if (transitions !== null) {
      transitions.forEach(transition => {
        transitionsForLanes.push(transition);
      });
    }
    lanes &= ~lane;
  }
  if (transitionsForLanes.length === 0) {
    return null;
  }
  return transitionsForLanes;
}
export function clearTransitionsForLanes(root: FiberRoot, lanes: Lane | Lanes) {
  if (!enableTransitionTracing) {
    return;
  }
  while (lanes > 0) {
    const index = laneToIndex(lanes);
    const lane = 1 << index;
    const transitions = root.transitionLanes[index];
    if (transitions !== null) {
      root.transitionLanes[index] = null;
    }
    lanes &= ~lane;
  }
}
export function getGroupNameOfHighestPriorityLane(lanes: Lanes): string {
  if (lanes & (SyncHydrationLane | SyncLane | InputContinuousHydrationLane | InputContinuousLane | DefaultHydrationLane | DefaultLane)) {
    return "Blocking";
  }
  if (lanes & GestureLane) {
    return "Gesture";
  }
  if (lanes & (TransitionHydrationLane | TransitionLanes)) {
    return "Transition";
  }
  if (lanes & RetryLanes) {
    return "Suspense";
  }
  if (lanes & (SelectiveHydrationLane | IdleHydrationLane | IdleLane | OffscreenLane | DeferredLane)) {
    return "Idle";
  }
  return "Other";
}