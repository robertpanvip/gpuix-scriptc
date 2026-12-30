// Context values live in an id-indexed array instead of on the context record.
// scriptc copies records across some function boundaries, so mutating
// context._currentValue in pushProvider did not reach readContext; an integer
// id survives the copy and keeps both sides on the same shared slot.
let nextContextId = 1;
const currentValues: Array<unknown> = [];
const currentValues2: Array<unknown> = [];

export function registerContextValue<T>(defaultValue: T): number {
  const id = nextContextId++;
  currentValues[id] = defaultValue;
  currentValues2[id] = defaultValue;
  return id;
}

export function getContextValue<T>(id: number, primary: boolean): T {
  return (primary ? currentValues[id] : currentValues2[id]) as T;
}

export function setContextValue<T>(id: number, value: T, primary: boolean): void {
  if (primary) {
    currentValues[id] = value;
  } else {
    currentValues2[id] = value;
  }
}
