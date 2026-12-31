// @ts-nocheck
export { ContextNotFoundError, NoOwnerError, NotReadyError, TimeoutError } from "./core/error.ts";
export { isPending, latest } from "./core/verdict.ts";
export { action } from "./core/action.ts";
export { clearSnapshots, heldRead, isEqual, markSnapshotScope, releaseSnapshotScope, runRefCallback, runWithOwner, setSnapshotCapture, setWriteHook, strictReadTracked, untrack, verdict } from "./core/core.ts";
export { enableExternalSource } from "./core/external.ts";
export { createOwner, createRoot, getNextChildId, getObserver, getOwner, isDisposed, peekNextChildId } from "./core/owner.ts";
export { setReadWatch, setSignalIdentities, signalName } from "./core/identities.ts";
export { createContext, getContext, setContext } from "./core/context.ts";
export { $REFRESH, SUPPORTS_PROXY } from "./core/constants.ts";
export { forgetThrownRead, setConsoleFooter } from "./core/dev.ts";
export { ROOT_ERROR_HOOK, actionDepth, clock, enforceLoadingBoundary, flush, isHidden, resetErrorHalt, setSwapHook } from "./core/scheduler.ts";
import "./core/effect.ts";
export { configureClientErrors } from "./core/error-hooks.ts";
export { checkForeignOwnerless, runAsSolidCopy } from "./core/copies.ts";
export { storeName } from "./store/edges.ts";
export { createEffect, createMemo, createOptimistic, createReaction, createRenderEffect, createSignal, createTrackedEffect, onCleanup, onFlush, onSettled, refresh, resolve, until } from "./signals.ts";
export { mapArray, repeat } from "./map.ts";
export { createOptimisticStore, createProjection, createStore, deep, reconcile, snapshot, storeHasFamily, storeHasOptimisticFamily, storeIsShallow } from "./store/index.ts";
export { affects } from "./affects.ts";
export { createDeferred } from "./deferred.ts";
export { from } from "./from.ts";
export { flatten } from "./flatten.ts";
export { createErrorBoundary, createLoadingBoundary } from "./boundaries.ts";
export { createRevealOrder } from "./reveal.ts";
export { $PROXY, $RECORD, $TARGET, $TRACK, isWrappable, markRaw } from "./store/types.ts";
export { MergeView, OmitView, SOURCE_MEMO, SOURCE_MERGE, SOURCE_OMIT, SOURCE_PLAIN, SOURCE_PROXY, hasStaticKeys, isStatic, merge, mergeSources, mergeView, omit, omitView, resolvedTable, sourceGet, sourceHas, sourceKeys, sourceOwners, viewOf } from "./store/utils.ts";
export { storePath } from "./store/storePath.ts";

/**
 * Observe tier (diagnostics channel, attribution hook slot + interaction
 * frame): dev and observe builds. The attribution engine itself is the
 * `@solidjs/signals/attribution` entry.
 */
const OBSERVE: unknown = undefined;

/** Dev tier (devtools hooks, graph traversal, console reporting): dev builds only. */
const DEV: unknown = undefined;
export { DEV, OBSERVE };
