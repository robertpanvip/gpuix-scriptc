import type { ReactDebugInfo } from "./ReactTypes";
export type ReactElement = {
  $$typeof: unknown;
  type: unknown;
  key: unknown;
  ref: unknown;
  props: unknown;
  _owner?: unknown;
  _store?: {
    validated: 0 | 1 | 2;
  };
  _debugInfo?: null | ReactDebugInfo;
  _debugStack?: Error;
  _debugTask?: null | ConsoleTask;
};