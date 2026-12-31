const isArrayImpl = Array.isArray;
function isArray(a: unknown): boolean {
  return isArrayImpl(a);
}
export default isArray;