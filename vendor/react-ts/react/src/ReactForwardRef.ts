// @ts-nocheck
import { REACT_FORWARD_REF_TYPE, REACT_MEMO_TYPE } from "shared/ReactSymbols";
export function forwardRef<Props, ElementType extends React$ElementType>(render: (props: Props, ref: React$RefSetter<React$ElementRef<ElementType>>) => React$Node) {
  // Official React 19 returns `{ $$typeof: REACT_FORWARD_REF_TYPE, render }`,
  // whose type contract is callable (`ForwardRefExoticComponent<P>`). scriptc
  // cannot cast that record to a callable (SC2002), so the runtime value is a
  // callable carrying the same official fields. The reconciler checks
  // `$$typeof` before `typeof === "function"` and calls `Component.render`
  // with the real ref, so the callable body is only a fallback for direct calls.
  const elementType = (props: Props): React$Node => render(props, (_value) => {});
  elementType.$$typeof = REACT_FORWARD_REF_TYPE;
  elementType.render = render;
  return elementType;
}
