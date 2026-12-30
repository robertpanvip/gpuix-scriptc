let didWarnAboutMessageChannel = false;
let enqueueTaskImpl: ((cb: () => void) => void) | null = null;

export default function enqueueTask(task: () => void): void {
  if (enqueueTaskImpl === null) {
    if (typeof setImmediate === "function") {
      enqueueTaskImpl = (callback: () => void) => {
        setImmediate(callback);
      };
    } else {
      enqueueTaskImpl = (callback: () => void) => {
        if (__DEV__) {
          if (didWarnAboutMessageChannel === false) {
            didWarnAboutMessageChannel = true;
            if (typeof MessageChannel === "undefined") {
              console.error("This browser does not have a MessageChannel implementation, " + "so enqueuing tasks via await act(async () => ...) will fail. " + "Please file an issue at https://github.com/react/react/issues " + "if you encounter this warning.");
            }
          }
        }
        const channel = new MessageChannel();
        channel.port1.onmessage = callback;
        channel.port2.postMessage(undefined);
      };
    }
  }
  enqueueTaskImpl(task);
}
