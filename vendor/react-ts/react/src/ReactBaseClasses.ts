import ReactNoopUpdateQueue from "./ReactNoopUpdateQueue";

const emptyObject = {};
if (__DEV__) {
  Object.freeze(emptyObject);
}

export class Component {
  props: any;
  context: any;
  refs: any;
  updater: any;

  get isReactComponent(): object {
    return {};
  }

  constructor(props: any, context: any, updater: any) {
    this.props = props;
    this.context = context;
    this.refs = emptyObject;
    this.updater = updater || ReactNoopUpdateQueue;
  }

  setState(partialState: any, callback?: any): void {
    if (typeof partialState !== "object" && typeof partialState !== "function" && partialState != null) {
      throw new Error("takes an object of state variables to update or a " + "function which returns an object of state variables.");
    }
    this.updater.enqueueSetState(this, partialState, callback, "setState");
  }

  forceUpdate(callback?: any): void {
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
