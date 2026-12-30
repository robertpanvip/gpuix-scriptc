export let hasBadMapPolyfill: boolean;
if (__DEV__) {
  hasBadMapPolyfill = false;
  try {
    const frozenObject = Object.freeze({});
    new Map([[frozenObject, null]]);
    new Set([frozenObject]);
  } catch (e) {
    hasBadMapPolyfill = true;
  }
}