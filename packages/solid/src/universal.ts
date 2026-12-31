import { createRoot, type Element as SolidElement } from "#solid"
import { createRenderer, type PanRenderer } from "#solid-universal-impl"
import type { RendererOptions } from "#solid-universal"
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

const options: RendererOptions<HostNode | HostParent> = {
  createElement: createHostElement,
  createTextNode: createHostText,
  replaceText(node, value) {
    if (!isHostText(node)) throw new TypeError("Expected a PAN text node")
    replaceHostText(node, value)
  },
  setProperty<T>(node, name, value: T, previous?: T) {
    if (
      node.kind !== "root" &&
      isHostPropertyValue(value) &&
      isHostPropertyValue(previous)
    ) {
      setHostProperty(node, name, value, previous)
    }
  },
  insertNode(parent: HostNode | HostParent, node: HostNode, anchor: unknown) {
    if (parent.kind === "text") {
      throw new TypeError("Expected PAN host nodes")
    }
    const before: HostNode | undefined =
      anchor === null || anchor === undefined ? undefined : (anchor as HostNode)
    insertHostNode(parent as HostParent, node, before)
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
}
const runtime: PanRenderer = createRenderer(options)

export function universalRender(code: () => SolidElement, root: HostParent): () => void {
  return createRoot((dispose) => {
    insert(root, code() as never)
    return dispose
  })
}

export const effect = runtime.effect
export const memo = runtime.memo
export function createComponent(component: unknown, props: unknown): SolidElement {
  const fn = component as (props: unknown) => SolidElement
  return fn(props)
}
export function createElement(
  tag: string,
  staticProps?: Record<string, unknown>
): HostNode {
  return createHostElement(tag, staticProps)
}
export const createTextNode = runtime.createTextNode
export const insertNode = runtime.insertNode
export const insert = runtime.insert
export const spread = runtime.spread
export const setProp = runtime.setProp
export const mergeProps = runtime.mergeProps
export const applyRef = runtime.applyRef
export const ref = runtime.ref
