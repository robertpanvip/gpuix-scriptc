export default function assign(target: object, source1: object | null | undefined, source2?: object | null): object {
  const dst = target as Record<string, unknown>;
  if (source1 !== null && source1 !== undefined) {
    const src = source1 as Record<string, unknown>;
    for (const key in src) {
      dst[key] = src[key];
    }
  }
  if (source2 !== null && source2 !== undefined) {
    const src = source2 as Record<string, unknown>;
    for (const key in src) {
      dst[key] = src[key];
    }
  }
  return target;
}
