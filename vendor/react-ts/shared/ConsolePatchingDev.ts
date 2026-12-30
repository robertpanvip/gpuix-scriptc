let disabledDepth = 0;
let prevLog;
let prevInfo;
let prevWarn;
let prevError;
let prevGroup;
let prevGroupCollapsed;
let prevGroupEnd;
function disabledLog() {}
disabledLog.__reactDisabledLog = true;
export function disableLogs(): void {
  if (__DEV__) {
    if (disabledDepth === 0) {
      prevLog = console.log;
      prevInfo = console.info;
      prevWarn = console.warn;
      prevError = console.error;
      prevGroup = console.log;
      prevGroupCollapsed = console.log;
      prevGroupEnd = console.log;
      const props = {
        configurable: true,
        enumerable: true,
        value: disabledLog,
        writable: true
      };
      Object.defineProperties(console, {
        info: props,
        log: props,
        warn: props,
        error: props,
        group: props,
        groupCollapsed: props,
        groupEnd: props
      });
    }
    disabledDepth++;
  }
}
export function reenableLogs(): void {
  if (__DEV__) {
    disabledDepth--;
    if (disabledDepth === 0) {
      const props = {
        configurable: true,
        enumerable: true,
        writable: true
      };
      Object.defineProperties(console, {
        log: {
          ...props,
          value: prevLog
        },
        info: {
          ...props,
          value: prevInfo
        },
        warn: {
          ...props,
          value: prevWarn
        },
        error: {
          ...props,
          value: prevError
        },
        group: {
          ...props,
          value: prevGroup
        },
        groupCollapsed: {
          ...props,
          value: prevGroupCollapsed
        },
        groupEnd: {
          ...props,
          value: prevGroupEnd
        }
      });
    }
    if (disabledDepth < 0) {
      console.error("disabledDepth fell below zero. " + "This is a bug in React. Please file an issue.");
    }
  }
}