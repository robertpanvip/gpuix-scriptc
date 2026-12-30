const didWarnStateUpdateForUnmountedComponent = {};
function warnNoop(publicInstance, callerName) {
  
}
const ReactNoopUpdateQueue = {
  isMounted: function (publicInstance) {
    return false;
  },
  enqueueForceUpdate: function (publicInstance, callback, callerName) {
    warnNoop(publicInstance, "forceUpdate");
  },
  enqueueReplaceState: function (publicInstance, completeState, callback, callerName) {
    warnNoop(publicInstance, "replaceState");
  },
  enqueueSetState: function (publicInstance, partialState, callback, callerName) {
    warnNoop(publicInstance, "setState");
  }
};
export default ReactNoopUpdateQueue;