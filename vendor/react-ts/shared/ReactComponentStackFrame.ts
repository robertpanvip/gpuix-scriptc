import { disableLogs, reenableLogs } from "shared/ConsolePatchingDev";
import ReactSharedInternals from "shared/ReactSharedInternals";
import DefaultPrepareStackTrace from "shared/DefaultPrepareStackTrace";
import { formatOwnerStack } from "./ReactOwnerStackFrames";
let prefix: string | undefined;
let suffix: string;
export function describeBuiltInComponentFrame(name: string): string {
  if (prefix === undefined) {
    try {
      throw Error();
    } catch (x) {
      const match = (x as { stack: string }).stack.trim().match(/\n( *(at )?)/);
      prefix = (match && match[1] || "") as unknown as string;
      suffix = (x as { stack: string }).stack.indexOf("\n    at") > -1 ? " (<anonymous>)" : (x as { stack: string }).stack.indexOf("@") > -1 ? "@unknown:0:0" : "";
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

export function describeNativeComponentFrame(fn: Function, construct: boolean): string {
  if (!fn || reentry) {
    return "";
  }
  
  reentry = true;
  const previousPrepareStackTrace = Error.prepareStackTrace;
  Error.prepareStackTrace = DefaultPrepareStackTrace;
  let previousDispatcher: unknown = null;
  
  try {
    const RunInRootFrame = (((((((((((((((((((({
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
              Fake.call(undefined);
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
              new (fn as new () => unknown)();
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
          if (sample && control && typeof (sample as Record<string | symbol, unknown>).stack === "string") {
            return [(sample as { stack: string | null | undefined }).stack, (control as { stack: string | null | undefined }).stack];
          }
        }
        return [null, null];
      }
    } as unknown as string | null | undefined) as string | null | undefined) as string | null | undefined) as string | null | undefined) as string | null | undefined) as string | null | undefined) as string | null | undefined) as string | null | undefined) as string | null | undefined) as string | null | undefined) as string | null | undefined) as string | null | undefined) as string | null | undefined) as string | null | undefined) as string | null | undefined) as string | null | undefined) as string | null | undefined) as string | null | undefined) as string | null | undefined) as string | null | undefined);
    // displayName assigned statically on function declaration
    const namePropDescriptor = Object.getOwnPropertyDescriptor((RunInRootFrame as unknown as Record<string | symbol, unknown>).DetermineComponentFrameRoot, "name");
    if (namePropDescriptor && namePropDescriptor.configurable) {
      Object.defineProperty((RunInRootFrame as unknown as Record<string | symbol, unknown>).DetermineComponentFrameRoot, "name", {
        value: "DetermineComponentFrameRoot"
      });
    }
    const [sampleStack, controlStack] = (RunInRootFrame as unknown as { DetermineComponentFrameRoot: () => [string | null | undefined, string | null | undefined] }).DetermineComponentFrameRoot();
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
                if ((fn as unknown as Record<string | symbol, unknown>).displayName && frame.includes("<anonymous>")) {
                  frame = frame.replace("<anonymous>", (fn as unknown as Record<string | symbol, unknown>).displayName as string);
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
    
    Error.prepareStackTrace = previousPrepareStackTrace;
  }
  const name = fn ? (fn as unknown as Record<string | symbol, unknown>).displayName || fn.name : "";
  const syntheticFrame = name ? describeBuiltInComponentFrame((name as string)) : "";
  
  return syntheticFrame;
}
export function describeClassComponentFrame(ctor: Function): string {
  return describeNativeComponentFrame(ctor, true);
}
export function describeFunctionComponentFrame(fn: Function): string {
  return describeNativeComponentFrame(fn, false);
}