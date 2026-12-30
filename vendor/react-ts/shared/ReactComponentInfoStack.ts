import type { ReactComponentInfo } from "shared/ReactTypes";
import { describeBuiltInComponentFrame } from "shared/ReactComponentStackFrame";
import { formatOwnerStack } from "shared/ReactOwnerStackFrames";
export function getOwnerStackByComponentInfoInDev(componentInfo: ReactComponentInfo): string {
  if (!__DEV__) {
    return "";
  }
  try {
    let info = "";
    if (!componentInfo.owner && typeof componentInfo.name === "string") {
      return describeBuiltInComponentFrame(componentInfo.name);
    }
    let owner: void | null | ReactComponentInfo = componentInfo;
    while (owner) {
      const ownerStack: Error | null | undefined = owner.debugStack;
      if (ownerStack != null) {
        owner = owner.owner;
        if (owner) {
          info += "\n" + formatOwnerStack(ownerStack);
        }
      } else {
        break;
      }
    }
    return info;
  } catch (x) {
    return "\nError generating stack: " + x.message + "\n" + x.stack;
  }
}