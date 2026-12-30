import type { RefObject } from "shared/ReactTypes";
export function createRef(): RefObject {
  const refObject = {
    current: null
  };
  // Note: the official build calls Object.seal(refObject) in dev, but scriptc
  // has no lowering for Object.seal, so the dev-only freeze is dropped here.
  return refObject;
}