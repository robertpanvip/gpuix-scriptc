import { REACT_FRAGMENT_TYPE } from "shared/ReactSymbols";
import { jsxProd, jsxProdSignatureRunningInDevWithDynamicChildren, jsxProdSignatureRunningInDevWithStaticChildren, jsxDEV as _jsxDEV } from "./ReactJSXElement";

import type { ReactElement } from "../../index";
type JsxFactory = (type: unknown, config: unknown, maybeKey?: unknown) => ReactElement;
const jsx: JsxFactory = (jsxProd as JsxFactory);
const jsxs: JsxFactory = (jsxProd as JsxFactory);
const jsxDEV: JsxFactory | undefined = undefined;
export { REACT_FRAGMENT_TYPE as Fragment, jsx, jsxs, jsxDEV };
