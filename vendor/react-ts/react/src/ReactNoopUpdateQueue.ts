const didWarnStateUpdateForUnmountedComponent = {};
function warnNoop(publicInstance: object, callerName: string): void {
  
}
const ReactNoopUpdateQueue = {
  isMounted: function (publicInstance: object): boolean {
    return false;
  },
  enqueueForceUpdate: function (publicInstance: object, callback?: unknown, callerName?: string): void {
    warnNoop(publicInstance, "forceUpdate");
  },
  enqueueReplaceState: function (publicInstance: object, completeState: unknown, callback?: unknown, callerName?: string): void {
    warnNoop(publicInstance, "replaceState");
  },
  enqueueSetState: function (publicInstance: object, partialState: unknown, callback?: unknown, callerName?: string): void {
    warnNoop(publicInstance, "setState");
  }
};
export default ReactNoopUpdateQueue;