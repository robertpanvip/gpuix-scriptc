function is(x: unknown, y: unknown) {
  const a = x as number;
  const b = y as number;
  return x === y && (a !== 0 || 1 / a === 1 / b) || x !== x && y !== y;
}
const objectIs: (x: unknown, y: unknown) => boolean = typeof Object.is === "function" ? Object.is : is;
export default objectIs;
