let enqueueTaskImpl: ((cb: () => void) => void) | null = null;

export default function enqueueTask(task: () => void): void {
  if (enqueueTaskImpl === null) {
    if (typeof setImmediate === "function") {
      enqueueTaskImpl = (callback: () => void) => {
        setImmediate(callback);
      };
    } else {
      enqueueTaskImpl = (callback: () => void) => {
        setTimeout(callback, 0);
      };
    }
  }
  enqueueTaskImpl(task);
}
