// @ts-nocheck
import DefaultPrepareStackTrace from "shared/DefaultPrepareStackTrace";
export function formatOwnerStack(error: Error): string {
  const prevPrepareStackTrace = Error.prepareStackTrace;
  Error.prepareStackTrace = DefaultPrepareStackTrace;
  let stack = error.stack;
  Error.prepareStackTrace = prevPrepareStackTrace;
  if (stack.startsWith("Error: react-stack-top-frame\n")) {
    stack = stack.slice(29);
  }
  let idx = stack.indexOf("\n");
  if (idx !== -1) {
    stack = stack.slice(idx + 1);
  }
  idx = stack.indexOf("react_stack_bottom_frame");
  if (idx !== -1) {
    idx = stack.slice(0, idx).lastIndexOf("\n");
  }
  if (idx !== -1) {
    stack = stack.slice(0, idx);
  } else {
    return "";
  }
  return stack;
}