import { REACT_CONSUMER_TYPE, REACT_CONTEXT_TYPE } from "shared/ReactSymbols";
import { registerContextValue } from "react-reconciler/src/ReactContextValues";
import type { ReactContext } from "shared/ReactTypes";
// Strict self-referential context: the runtime Provider IS the context object
// (same contract as the official implementation). Both cyclic fields start as
// null in a `T | null` union slot and are narrowed after assignment.
export function createContext<T>(defaultValue: T): ReactContext<T> {
  const id = registerContextValue(defaultValue);
  const context: ReactContext<T> = {
    id,
    $$typeof: REACT_CONTEXT_TYPE,
    _currentValue: defaultValue,
    _currentValue2: defaultValue,
    _threadCount: 0,
    Provider: null,
    Consumer: null
  };
  // The runtime Provider IS the context object (same contract as the
  // official implementation).
  context.Provider = context;
  context.Consumer = {
    $$typeof: REACT_CONSUMER_TYPE,
    _context: context
  };
  
  return context;
}