import type { Fiber } from "./ReactInternalTypes";
import type { LazyComponent } from "react/src/ReactLazy";
import type { Effect } from "./ReactFiberHooks";
import type { CapturedValue } from "./ReactCapturedValue";
import { isRendering, setIsRendering } from "./ReactCurrentFiber";
import { captureCommitPhaseError } from "./ReactFiberWorkLoop";
const callComponent = {
  react_stack_bottom_frame: function <Props, Arg, R>(Component: (p: Props, arg: Arg) => R, props: Props, secondArg: Arg): R {
    const wasRendering = isRendering;
    setIsRendering(true);
    try {
      const result = Component(props, secondArg);
      return result;
    } finally {
      setIsRendering(wasRendering);
    }
  }
};
export const callComponentInDEV: <Props, Arg, R>(Component: (p: Props, arg: Arg) => R, props: Props, secondArg: Arg) => R = (null as unknown as <Props, Arg, R>(Component: (p: Props, arg: Arg) => R, props: Props, secondArg: Arg) => R);
interface ClassInstance<R> {
  render: () => R;
  componentDidMount: () => void;
  componentDidUpdate: (prevProps: Object, prevState: Object, snaphot: Object) => void;
  componentDidCatch: (error: unknown, errorInfo: {
    componentStack: string;
  }) => void;
  componentWillUnmount: () => void;
}
const callRender = {
  react_stack_bottom_frame: function <R>(instance: ClassInstance<R>): R {
    const wasRendering = isRendering;
    setIsRendering(true);
    try {
      const result = instance.render();
      return result;
    } finally {
      setIsRendering(wasRendering);
    }
  }
};
export const callRenderInDEV: <R>(instance: ClassInstance<R>) => (arg0: R) => R = (null as unknown as <R>(instance: ClassInstance<R>) => (arg0: R) => R);
const callComponentDidMount = {
  react_stack_bottom_frame: function (finishedWork: Fiber, instance: ClassInstance<unknown>): void {
    try {
      instance.componentDidMount();
    } catch (error) {
      captureCommitPhaseError(finishedWork, finishedWork.return, error);
    }
  }
};
export const callComponentDidMountInDEV: (finishedWork: Fiber, instance: ClassInstance<unknown>) => void = (null as unknown as (finishedWork: Fiber, instance: ClassInstance<unknown>) => void);
const callComponentDidUpdate = {
  react_stack_bottom_frame: function (finishedWork: Fiber, instance: ClassInstance<unknown>, prevProps: Object, prevState: Object, snapshot: Object): void {
    try {
      instance.componentDidUpdate(prevProps, prevState, snapshot);
    } catch (error) {
      captureCommitPhaseError(finishedWork, finishedWork.return, error);
    }
  }
};
export const callComponentDidUpdateInDEV: (finishedWork: Fiber, instance: ClassInstance<unknown>, prevProps: Object, prevState: Object, snaphot: Object) => void = (null as unknown as (finishedWork: Fiber, instance: ClassInstance<unknown>, prevProps: Object, prevState: Object, snaphot: Object) => void);
const callComponentDidCatch = {
  react_stack_bottom_frame: function (instance: ClassInstance<unknown>, errorInfo: CapturedValue<unknown>): void {
    const error = errorInfo.value;
    const stack = errorInfo.stack;
    instance.componentDidCatch(error, {
      componentStack: stack !== null ? stack : ""
    });
  }
};
export const callComponentDidCatchInDEV: (instance: ClassInstance<unknown>, errorInfo: CapturedValue<unknown>) => void = (null as unknown as (instance: ClassInstance<unknown>, errorInfo: CapturedValue<unknown>) => void);
const callComponentWillUnmount = {
  react_stack_bottom_frame: function (current: Fiber, nearestMountedAncestor: Fiber | null, instance: ClassInstance<unknown>): void {
    try {
      instance.componentWillUnmount();
    } catch (error) {
      captureCommitPhaseError(current, nearestMountedAncestor, error);
    }
  }
};
export const callComponentWillUnmountInDEV: (current: Fiber, nearestMountedAncestor: Fiber | null, instance: ClassInstance<unknown>) => void = (null as unknown as (current: Fiber, nearestMountedAncestor: Fiber | null, instance: ClassInstance<unknown>) => void);
const callCreate = {
  react_stack_bottom_frame: function (effect: Effect): (() => void) | {} | void | null {
    const create = effect.create;
    const inst = effect.inst;
    const destroy = create();
    inst.destroy = destroy;
    return destroy;
  }
};
export const callCreateInDEV: (effect: Effect) => (() => void) | void = (null as unknown as (effect: Effect) => (() => void) | void);
const callDestroy = {
  react_stack_bottom_frame: function (current: Fiber, nearestMountedAncestor: Fiber | null, destroy: () => void): void {
    try {
      destroy();
    } catch (error) {
      captureCommitPhaseError(current, nearestMountedAncestor, error);
    }
  }
};
export const callDestroyInDEV: (current: Fiber, nearestMountedAncestor: Fiber | null, destroy: (() => void) | ((arg0: {}) => void)) => void = (null as unknown as (current: Fiber, nearestMountedAncestor: Fiber | null, destroy: (() => void) | ((arg0: {}) => void)) => void);
const callLazyInit = {
  react_stack_bottom_frame: function (lazy: LazyComponent<unknown, unknown>): unknown {
    const payload = lazy._payload;
    const init = lazy._init;
    return init(payload);
  }
};
export const callLazyInitInDEV: (lazy: LazyComponent<unknown, unknown>) => unknown = (null as unknown as (lazy: LazyComponent<unknown, unknown>) => unknown);