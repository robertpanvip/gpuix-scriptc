export let viewTransitionHostInstanceIdx = 0;
export function resetViewTransitionHostInstanceIdx(): void {
  viewTransitionHostInstanceIdx = 0;
}
export function bumpViewTransitionHostInstanceIdx(): void {
  viewTransitionHostInstanceIdx = viewTransitionHostInstanceIdx + 1;
}
