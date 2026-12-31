import is from "./objectIs";
import hasOwnProperty from "./hasOwnProperty";
function shallowEqual(objA: unknown, objB: unknown): boolean {
  if (is(objA, objB)) {
    return true;
  }
  if (typeof objA !== "object" || objA === null || typeof objB !== "object" || objB === null) {
    return false;
  }
  const a = objA as Record<string, unknown>;
  const b = objB as Record<string, unknown>;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) {
    return false;
  }
  for (let i = 0; i < keysA.length; i++) {
    const currentKey = keysA[i];
    if (!hasOwnProperty.call(objB, currentKey) || !is(a[currentKey], b[currentKey])) {
      return false;
    }
  }
  return true;
}
export default shallowEqual;