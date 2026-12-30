import ReactSharedInternals from "shared/ReactSharedInternals";
import { enableViewTransition, enableGestureTransition } from "shared/ReactFeatureFlags";
import { startTransition } from "./ReactStartTransition";
export type TransitionTypes = Array<string>;
export function addTransitionType(type: string): void {
  if (enableViewTransition) {
    const transition = ReactSharedInternals.T;
    if (transition !== null) {
      const transitionTypes = transition.types;
      if (transitionTypes === null) {
        transition.types = [type];
      } else if (transitionTypes.indexOf(type) === -1) {
        transitionTypes.push(type);
      }
    } else {
      
      startTransition(() => addTransitionType(type));
    }
  }
}