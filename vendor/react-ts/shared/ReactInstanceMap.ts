export function get(key: { _reactInternals?: unknown }): unknown {
  return key._reactInternals;
}
export function set(key: { _reactInternals?: unknown }, value: unknown): void {
  key._reactInternals = value;
}