// @ts-nocheck
declare const __PROFILE__: boolean;
declare const __VARIANT__: boolean;
declare const __EXPERIMENTAL__: boolean;
declare const __NEXT_MAJOR__: boolean;
declare const __REACT_DEVTOOLS_GLOBAL_HOOK__: unknown;
declare const IS_REACT_ACT_ENVIRONMENT: boolean;

// Flow built-in / React-internal global types retained from official Flow source
type $FlowFixMe = unknown;
type ConsoleTask = { name: string; run: (fn: () => void) => void };
type React$Node = unknown;
type React$ElementType = unknown;
type React$ElementRef<E> = unknown;
type React$RefSetter<T> = (value: T | null) => void;
type React$Element<T> = unknown;
declare module "react-dom" {
  const ReactDOM: Record<string, unknown>;
  export = ReactDOM;
}
