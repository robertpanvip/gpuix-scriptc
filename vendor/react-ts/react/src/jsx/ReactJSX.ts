import { REACT_FRAGMENT_TYPE } from "shared/ReactSymbols";
import { jsxProd, jsxProdSignatureRunningInDevWithDynamicChildren, jsxProdSignatureRunningInDevWithStaticChildren, jsxDEV as _jsxDEV } from "./ReactJSXElement";
const jsx: any = __DEV__ ? jsxProdSignatureRunningInDevWithDynamicChildren : jsxProd;
const jsxs: any = __DEV__ ? jsxProdSignatureRunningInDevWithStaticChildren : jsxProd;
const jsxDEV: any = __DEV__ ? _jsxDEV : undefined;
export { REACT_FRAGMENT_TYPE as Fragment, jsx, jsxs, jsxDEV };