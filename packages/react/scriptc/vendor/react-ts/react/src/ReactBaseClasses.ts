import ReactNoopUpdateQueue from "./ReactNoopUpdateQueue";

const emptyObject = {};

export interface ReactClassUpdater {
  isMounted(publicInstance: object): boolean;
  enqueueForceUpdate(publicInstance: object, callback?: unknown, callerName?: string): void;
  enqueueReplaceState(publicInstance: object, completeState: unknown, callback?: unknown, callerName?: string): void;
  enqueueSetState(publicInstance: object, partialState: unknown, callback?: unknown, callerName?: string): void;
}

export class Component {
  props: unknown;
  context: unknown;
  refs: unknown;
  updater: ReactClassUpdater;

  get isReactComponent(): object {
    return {};
  }

  constructor(props: unknown, context: unknown, updater?: ReactClassUpdater) {
    this.props = props;
    this.context = context;
    this.refs = emptyObject;
    this.updater = updater || (ReactNoopUpdateQueue as unknown as ReactClassUpdater);
  }

  setState(partialState: unknown, callback?: unknown): void {
    if (typeof partialState !== "object" && typeof partialState !== "function" && partialState != null) {
      throw new Error("takes an object of state variables to update or a " + "function which returns an object of state variables.");
    }
    this.updater.enqueueSetState(this, partialState, callback, "setState");
  }

  forceUpdate(callback?: unknown): void {
    this.updater.enqueueForceUpdate(this, callback, "forceUpdate");
  }

  isMounted(): undefined {
    console.warn("%s(...) is deprecated in plain JavaScript React classes. %s", "isMounted", "Instead, make sure to clean up subscriptions and pending requests in componentWillUnmount to prevent memory leaks.");
    return undefined;
  }

  replaceState(): undefined {
    console.warn("%s(...) is deprecated in plain JavaScript React classes. %s", "replaceState", "Refactor your code to use setState instead (see https://github.com/react/react/issues/3236).");
    return undefined;
  }
}

export class PureComponent extends Component {
  get isPureReactComponent(): boolean {
    return true;
  }
}
