// @ts-nocheck
import type { Dispatcher, AsyncDispatcher } from "react-reconciler/src/ReactInternalTypes";
import type { OutsideRenderCacheCall } from "react-reconciler/src/ReactFiberClientCache";
import type { FizzAsyncContext } from "react-server/src/ReactFizzServer";
import type { Transition } from "./ReactStartTransition";
import type { GestureProvider, GestureOptions } from "shared/ReactTypes";
import { enableGestureTransition } from "shared/ReactFeatureFlags";
type onStartTransitionFinish = (arg0: Transition, arg1: unknown) => void;
type onStartGestureTransitionFinish = (arg0: Transition, arg1: GestureProvider, arg2: GestureOptions | null | undefined) => () => void;
export type SharedStateClient = {
  H: null | Dispatcher;
  A: null | AsyncDispatcher;
  T: null | Transition;
  S: null | onStartTransitionFinish;
  G: null | onStartGestureTransitionFinish;
  asyncContext: null | FizzAsyncContext;
  C: null | OutsideRenderCacheCall;
  actQueue: null | Array<RendererTask>;
  asyncTransitions: number;
  isBatchingLegacy: boolean;
  didScheduleLegacyUpdate: boolean;
  didUsePromise: boolean;
  thrownErrors: Array<unknown>;
  getCurrentStack: null | (() => string);
  recentlyCreatedOwnerStacks: 0;
};
export type RendererTask = (arg0: boolean) => RendererTask | null;
const ReactSharedInternals: SharedStateClient = {
  H: null,
  A: null,
  T: null,
  S: null,
  G: null,
  C: null,
  asyncContext: null,
  actQueue: null,
  asyncTransitions: 0,
  isBatchingLegacy: false,
  didScheduleLegacyUpdate: false,
  didUsePromise: false,
  thrownErrors: [],
  getCurrentStack: null,
  recentlyCreatedOwnerStacks: 0
};
export default ReactSharedInternals;