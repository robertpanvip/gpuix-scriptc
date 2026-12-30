export default function assign(target: any, source1: any, source2?: any): any {
  if (source1 !== null && source1 !== undefined) {
    for (const key in source1) {
      target[key] = source1[key];
    }
  }
  if (source2 !== null && source2 !== undefined) {
    for (const key in source2) {
      target[key] = source2[key];
    }
  }
  return target;
}
