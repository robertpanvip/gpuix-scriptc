function prepareStackTrace(error: Error, structuredStackTrace: CallSite[]): string {
  const name = error.name || "Error";
  const message = error.message || "";
  let stack = name + ": " + message;
  for (let i = 0; i < structuredStackTrace.length; i++) {
    stack += "\n    at " + structuredStackTrace[i].toString();
  }
  return stack;
}
export default prepareStackTrace;