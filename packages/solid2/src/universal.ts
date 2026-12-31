import { createRoot, type Element as SolidElement } from "../vendor/solid-js/solid.js"
import { createRenderer } from "../vendor/universal/universal.js"
import {
  createHostElement,
  createHostText,
  getFirstChild,
  getNextSibling,
  getParentNode,
  insertHostNode,
  isHostText,
  isHostPropertyValue,
  removeHostNode,
  replaceHostText,
  setHostProperty,
  type HostNode,
  type HostParent,
} from "./host.js"

const runtime = createRenderer<HostNode | HostParent>({
  createElement: createHostElement,
  createTextNode: createHostText,
  replaceText(node, value) {
    if (!isHostText(node)) throw new TypeError("Expected a PAN text node")
    replaceHostText(node, value)
  },
  setProperty(node, name, value, previous) {
    if (
      node.kind !== "root" &&
      isHostPropertyValue(value) &&
      isHostPropertyValue(previous)
    ) {
      setHostProperty(node, name, value, previous)
    }
  },
  insertNode(parent, node, anchor) {
    if (parent.kind === "text" || node.kind === "root" || anchor?.kind === "root") {
      throw new TypeError("Expected PAN host nodes")
    }
    insertHostNode(parent, node, anchor)
  },
  isTextNode: isHostText,
  removeNode(parent, node) {
    if (parent.kind === "text" || node.kind === "root") {
      throw new TypeError("Expected PAN host nodes")
    }
    removeHostNode(parent, node)
  },
  getParentNode(node) {
    return node.kind === "root" ? undefined : getParentNode(node)
  },
  getFirstChild(node) {
    return node.kind === "text" ? undefined : getFirstChild(node)
  },
  getNextSibling(node) {
    return node.kind === "root" ? undefined : getNextSibling(node)
  },
})

export function universalRender(code: () => SolidElement, root: HostParent): () => void {
  return createRoot((dispose) => {
    runtime.insert(root, code() as HostNode | HostParent)
    return dispose
  })
}

export const effect = runtime.effect
export const memo = runtime.memo
export const createComponent = runtime.createComponent
export const createElement = runtime.createElement
export const createTextNode = runtime.createTextNode
export const insertNode = runtime.insertNode
export const insert = runtime.insert
export const spread = runtime.spread
export const setProp = runtime.setProp
export const mergeProps = runtime.mergeProps
export const applyRef = runtime.applyRef
export const ref = runtime.ref
