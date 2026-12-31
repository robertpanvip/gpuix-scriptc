const reportGlobalError: (error: unknown) => void = typeof reportError === "function" ? reportError : error => {
  if (typeof window === "object" && typeof window.ErrorEvent === "function") {
    const message = typeof error === "object" && error !== null && typeof (error as Record<string | symbol, unknown>).message === "string" ? String((error as Record<string | symbol, unknown>).message) : String(error);
    const event = new window.ErrorEvent("error", {
      bubbles: true,
      cancelable: true,
      message: message,
      error: error
    });
    const shouldLog = window.dispatchEvent(event);
    if (!shouldLog) {
      return;
    }
  }
  // Note: the official build falls back to `process.emit("uncaughtException")`
  // in Node, but scriptc cannot lower process.emit in a program with Node
  // islands, so the static build logs via console instead.
  console["error"](error);
};
export default reportGlobalError;