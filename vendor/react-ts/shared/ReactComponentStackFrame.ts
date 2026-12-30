// @ts-nocheck
import { disableLogs, reenableLogs } from "shared/ConsolePatchingDev";
import ReactSharedInternals from "shared/ReactSharedInternals";
import DefaultPrepareStackTrace from "shared/DefaultPrepareStackTrace";
import { formatOwnerStack } from "./ReactOwnerStackFrames";
let prefix;
let suffix;
export function describeBuiltInComponentFrame(name: string): string {
  if (prefix === undefined) {
    try {
      throw Error();
    } catch (x) {
      const match = x.stack.trim().match(/\n( *(at )?)/);
      prefix = match && match[1] || "";
      suffix = x.stack.indexOf("\n    at") > -1 ? " (<anonymous>)" : x.stack.indexOf("@") > -1 ? "@unknown:0:0" : "";
    }
  }
  return "\n" + prefix + name + suffix;
}
export function describeDebugInfoFrame(name: string, env: string | null | undefined, location: Error | null | undefined): string {
  if (location != null) {
    const childStack = formatOwnerStack(location);
    const idx = childStack.lastIndexOf("\n");
    const lastLine = idx === -1 ? childStack : childStack.slice(idx + 1);
    if (lastLine.indexOf(name) !== -1) {
      return "\n" + lastLine;
    }
  }
  return describeBuiltInComponentFrame(name + (env ? " [" + env + "]" : ""));
}
let reentry = false;
let componentFrameCache;
if (__DEV__) {
  const PossiblyWeakMap = typeof WeakMap === "function" ? WeakMap : Map;
  componentFrameCache = new PossiblyWeakMap();
}
export function describeNativeComponentFrame(fn: Function, construct: boolean): string {
  if (!fn || reentry) {
    return "";
  }
  if (__DEV__) {
    const frame = componentFrameCache.get(fn);
    if (frame !== undefined) {
      return frame;
    }
  }
  reentry = true;
  const previousPrepareStackTrace = Error.prepareStackTrace;
  Error.prepareStackTrace = DefaultPrepareStackTrace;
  let previousDispatcher: any = null;
  if (__DEV__) {
    previousDispatcher = ReactSharedInternals.H;
    ReactSharedInternals.H = null;
    disableLogs();
  }
  try {
    const RunInRootFrame = {
      DetermineComponentFrameRoot(): [string | null | undefined, string | null | undefined] {
        let control;
        try {
          if (construct) {
            const Fake = function () {
              throw Error();
            };
            Object.defineProperty(Fake.prototype, "props", {
              set: function () {
                throw Error();
              }
            });
            // scriptc has no lowering for Reflect.construct; use the direct call path.
            try {
              Fake.call();
            } catch (x) {
              control = x;
            }
            let prototypeModified = false;
            let prevProps;
            try {
              prevProps = Object.getOwnPropertyDescriptor(fn.prototype, "props");
              Object.defineProperty(fn.prototype, "props", {
                configurable: true,
                set() {
                  throw Error();
                }
              });
              prototypeModified = true;
              new fn();
            } finally {
              if (prototypeModified) {
                if (prevProps !== undefined) {
                  Object.defineProperty(fn.prototype, "props", prevProps);
                } else {
                  delete fn.prototype.props;
                }
              }
            }
          } else {
            try {
              throw Error();
            } catch (x) {
              control = x;
            }
            const maybePromise = fn();
            if (maybePromise && typeof maybePromise.catch === "function") {
              maybePromise.catch(() => {});
            }
          }
        } catch (sample) {
          if (sample && control && typeof sample.stack === "string") {
            return [sample.stack, control.stack];
          }
        }
        return [null, null];
      }
    };
    // displayName assigned statically on function declaration
    const namePropDescriptor = Object.getOwnPropertyDescriptor(RunInRootFrame.DetermineComponentFrameRoot, "name");
    if (namePropDescriptor && namePropDescriptor.configurable) {
      Object.defineProperty(RunInRootFrame.DetermineComponentFrameRoot, "name", {
        value: "DetermineComponentFrameRoot"
      });
    }
    const [sampleStack, controlStack] = RunInRootFrame.DetermineComponentFrameRoot();
    if (sampleStack && controlStack) {
      const sampleLines = sampleStack.split("\n");
      const controlLines = controlStack.split("\n");
      let s = 0;
      let c = 0;
      while (s < sampleLines.length && !sampleLines[s].includes("DetermineComponentFrameRoot")) {
        s++;
      }
      while (c < controlLines.length && !controlLines[c].includes("DetermineComponentFrameRoot")) {
        c++;
      }
      if (s === sampleLines.length || c === controlLines.length) {
        s = sampleLines.length - 1;
        c = controlLines.length - 1;
        while (s >= 1 && c >= 0 && sampleLines[s] !== controlLines[c]) {
          c--;
        }
      }
      for (; s >= 1 && c >= 0; s--, c--) {
        if (sampleLines[s] !== controlLines[c]) {
          if (s !== 1 || c !== 1) {
            do {
              s--;
              c--;
              if (c < 0 || sampleLines[s] !== controlLines[c]) {
                let frame = "\n" + sampleLines[s].replace(" at new ", " at ");
                if (fn.displayName && frame.includes("<anonymous>")) {
                  frame = frame.replace("<anonymous>", fn.displayName);
                }
                if (__DEV__) {
                  if (typeof fn === "function") {
                    componentFrameCache.set(fn, frame);
                  }
                }
                return frame;
              }
            } while (s >= 1 && c >= 0);
          }
          break;
        }
      }
    }
  } finally {
    reentry = false;
    if (__DEV__) {
      ReactSharedInternals.H = previousDispatcher;
      reenableLogs();
    }
    Error.prepareStackTrace = previousPrepareStackTrace;
  }
  const name = fn ? fn.displayName || fn.name : "";
  const syntheticFrame = name ? describeBuiltInComponentFrame(name) : "";
  if (__DEV__) {
    if (typeof fn === "function") {
      componentFrameCache.set(fn, syntheticFrame);
    }
  }
  return syntheticFrame;
}
export function describeClassComponentFrame(ctor: Function): string {
  return describeNativeComponentFrame(ctor, true);
}
export function describeFunctionComponentFrame(fn: Function): string {
  return describeNativeComponentFrame(fn, false);
}