// @ts-nocheck
let affectsHooks: unknown = null;
function installAffectsHooks(o: unknown) {
  affectsHooks = o;
}
export { affectsHooks, installAffectsHooks };
