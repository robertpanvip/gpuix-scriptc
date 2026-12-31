import { OMITTED_PROP_ERROR } from "shared/ReactFlightPropertyAccess";
import hasOwnProperty from "shared/hasOwnProperty";
import isArray from "shared/isArray";
import { REACT_ELEMENT_TYPE } from "./ReactSymbols";
import getComponentNameFromType from "./getComponentNameFromType";
const EMPTY_ARRAY = 0;
const COMPLEX_ARRAY = 1;
const PRIMITIVE_ARRAY = 2;
const ENTRIES_ARRAY = 3;
const OBJECT_WIDTH_LIMIT = 100;
function getArrayKind(array: Object): 0 | 1 | 2 | 3 {
  let kind: 0 | 1 | 2 | 3 = EMPTY_ARRAY;
  for (let i = 0; i < (array as { length: number }).length && i < OBJECT_WIDTH_LIMIT; i++) {
    const value = (array as Record<string | symbol, unknown>)[i];
    if (typeof value === "object" && value !== null) {
      if (isArray(value) && (value as Array<unknown>).length === 2 && typeof (value as Array<unknown>)[0] === "string") {
        if (kind !== EMPTY_ARRAY && kind !== ENTRIES_ARRAY) {
          return COMPLEX_ARRAY;
        }
        kind = ENTRIES_ARRAY;
      } else {
        return COMPLEX_ARRAY;
      }
    } else if (typeof value === "function") {
      return COMPLEX_ARRAY;
    } else if (typeof value === "string" && value.length > 50) {
      return COMPLEX_ARRAY;
    } else if (kind !== EMPTY_ARRAY && kind !== PRIMITIVE_ARRAY) {
      return COMPLEX_ARRAY;
    } else if (typeof value === "bigint") {
      return COMPLEX_ARRAY;
    } else {
      kind = PRIMITIVE_ARRAY;
    }
  }
  return kind;
}
export function addObjectToProperties(object: Object, properties: Array<[string, string]>, indent: number, prefix: string): void {
  if (ArrayBuffer.isView(object)) {
    return;
  }
  let addedProperties = 0;
  for (const key in object) {
    if (hasOwnProperty.call(object, key) && key[0] !== "_") {
      addedProperties++;
      const value = (object as Record<string | symbol, unknown>)[key];
      addValueToProperties(key, value, properties, indent, prefix);
      if (addedProperties >= OBJECT_WIDTH_LIMIT) {
        properties.push([prefix + "\xA0\xA0".repeat(indent) + "Only " + OBJECT_WIDTH_LIMIT + " properties are shown. React will not log more properties of this object.", ""]);
        break;
      }
    }
  }
}
function readReactElementTypeof(value: Object): unknown {
  return "$$typeof" in value && hasOwnProperty.call(value, "$$typeof") ? value.$$typeof : undefined;
}
export function addValueToProperties(propertyName: string, value: unknown, properties: Array<[string, string]>, indent: number, prefix: string): void {
  let desc;
  switch (typeof value) {
    case "object":
      if (value === null) {
        desc = "null";
        break;
      } else {
        if (readReactElementTypeof(value) === REACT_ELEMENT_TYPE) {
          const typeName = getComponentNameFromType((value as Record<string | symbol, unknown>).type) || "…";
          const key = (value as Record<string | symbol, unknown>).key;
          const props: unknown = (value as Record<string | symbol, unknown>).props;
          const propsKeys = Object.keys(props as Record<string, unknown>);
          const propsLength = propsKeys.length;
          if (key == null && propsLength === 0) {
            desc = "<" + typeName + " />";
            break;
          }
          if (indent < 3 || propsLength === 1 && propsKeys[0] === "children" && key == null) {
            desc = "<" + typeName + " … />";
            break;
          }
          properties.push([prefix + "\xA0\xA0".repeat(indent) + propertyName, "<" + typeName]);
          if (key !== null) {
            addValueToProperties("key", key, properties, indent + 1, prefix);
          }
          let hasChildren = false;
          let addedProperties = 0;
          for (const propKey in props as Record<string, unknown>) {
            addedProperties++;
            if (propKey === "children") {
              if ((props as DynamicValue).children != null && (!isArray((props as DynamicValue).children) || (props as { children: Array<unknown> }).children.length > 0)) {
                hasChildren = true;
              }
            } else if (hasOwnProperty.call(props, propKey) && propKey[0] !== "_") {
              addValueToProperties(propKey, (props as DynamicValue)[propKey], properties, indent + 1, prefix);
            }
            if (addedProperties >= OBJECT_WIDTH_LIMIT) {
              break;
            }
          }
          properties.push(["", hasChildren ? ">…</" + typeName + ">" : "/>"]);
          return;
        }
        const objectToString = Object.prototype.toString.call(value);
        let objectName = objectToString.slice(8, objectToString.length - 1);
        if (ArrayBuffer.isView(value)) {
          const length = (value as unknown as { length: unknown }).length;
          desc = typeof length === "number" ? objectName + "(" + length + ")" : objectName;
          break;
        }
        if (objectName === "Array") {
          const array: Array<unknown> = value as unknown[];
          const didTruncate = array.length > OBJECT_WIDTH_LIMIT;
          const kind = getArrayKind(array);
          if (kind === PRIMITIVE_ARRAY || kind === EMPTY_ARRAY) {
            desc = JSON.stringify(didTruncate ? array.slice(0, OBJECT_WIDTH_LIMIT).concat("…") : array);
            break;
          } else if (kind === ENTRIES_ARRAY) {
            properties.push([prefix + "\xA0\xA0".repeat(indent) + propertyName, ""]);
            for (let i = 0; i < array.length && i < OBJECT_WIDTH_LIMIT; i++) {
              const entry = array[i];
              addValueToProperties(((entry as DynamicValue)[0] as unknown as string), (entry as DynamicValue)[1], properties, indent + 1, prefix);
            }
            if (didTruncate) {
              addValueToProperties(OBJECT_WIDTH_LIMIT.toString(), "…", properties, indent + 1, prefix);
            }
            return;
          }
        }
        if (objectName === "Promise") {
          if ((value as Record<string | symbol, unknown>).status === "fulfilled") {
            const idx = properties.length;
            addValueToProperties(propertyName, (value as Record<string | symbol, unknown>).value, properties, indent, prefix);
            if (properties.length > idx) {
              const insertedEntry = properties[idx];
              insertedEntry[1] = "Promise<" + (insertedEntry[1] || "Object") + ">";
              return;
            }
          } else if ((value as Record<string | symbol, unknown>).status === "rejected") {
            const idx = properties.length;
            addValueToProperties(propertyName, (value as Record<string | symbol, unknown>).reason, properties, indent, prefix);
            if (properties.length > idx) {
              const insertedEntry = properties[idx];
              insertedEntry[1] = "Rejected Promise<" + insertedEntry[1] + ">";
              return;
            }
          }
          properties.push(["\xA0\xA0".repeat(indent) + propertyName, "Promise"]);
          return;
        }
        if (objectName === "Object") {
          const proto: unknown = Object.getPrototypeOf(value);
          if (proto && typeof proto.constructor === "function") {
            objectName = proto.constructor.name;
          }
        }
        properties.push([prefix + "\xA0\xA0".repeat(indent) + propertyName, objectName === "Object" ? indent < 3 ? "" : "…" : objectName]);
        if (indent < 3) {
          addObjectToProperties(value, properties, indent + 1, prefix);
        }
        return;
      }
    case "function":
      const functionName = value.name;
      if (functionName === "" || typeof functionName !== "string") {
        desc = "() => {}";
      } else {
        desc = functionName + "() {}";
      }
      break;
    case "string":
      if (value === OMITTED_PROP_ERROR) {
        desc = "…";
      } else {
        desc = JSON.stringify(value.length >= 1024 ? value.slice(0, 1023) + "…" : value);
      }
      break;
    case "undefined":
      desc = "undefined";
      break;
    case "boolean":
      desc = value ? "true" : "false";
      break;
    default:
      desc = String(value);
  }
  properties.push([prefix + "\xA0\xA0".repeat(indent) + propertyName, desc]);
}
const REMOVED = "-\xA0";
const ADDED = "+\xA0";
const UNCHANGED = "\u2007\xA0";
export function addObjectDiffToProperties(prev: Object, next: Object, properties: Array<[string, string]>, indent: number): boolean {
  let isDeeplyEqual = true;
  let prevPropertiesChecked = 0;
  for (const key in prev) {
    if (prevPropertiesChecked > OBJECT_WIDTH_LIMIT) {
      properties.push(["Previous object has more than " + OBJECT_WIDTH_LIMIT + " properties. React will not attempt to diff objects with too many properties.", ""]);
      isDeeplyEqual = false;
      break;
    }
    if (!(key in next)) {
      properties.push([REMOVED + "\xA0\xA0".repeat(indent) + key, "…"]);
      isDeeplyEqual = false;
    }
    prevPropertiesChecked++;
  }
  let nextPropertiesChecked = 0;
  for (const key in next) {
    if (nextPropertiesChecked > OBJECT_WIDTH_LIMIT) {
      properties.push(["Next object has more than " + OBJECT_WIDTH_LIMIT + " properties. React will not attempt to diff objects with too many properties.", ""]);
      isDeeplyEqual = false;
      break;
    }
    if (key in prev) {
      const prevValue = (prev as Record<string | symbol, unknown>)[key];
      const nextValue = (next as Record<string | symbol, unknown>)[key];
      if (prevValue !== nextValue) {
        if (indent === 0 && key === "children") {
          const line = "\xA0\xA0".repeat(indent) + key;
          properties.push([REMOVED + line, "…"], [ADDED + line, "…"]);
          isDeeplyEqual = false;
          continue;
        }
        if (indent >= 3) {} else if (typeof prevValue === "object" && typeof nextValue === "object" && prevValue !== null && nextValue !== null && readReactElementTypeof(prevValue) === readReactElementTypeof(nextValue)) {
          if (readReactElementTypeof(nextValue) === REACT_ELEMENT_TYPE) {
            if ((prevValue as { type: unknown; key: unknown }).type === (nextValue as { type: unknown; key: unknown }).type && (prevValue as { type: unknown; key: unknown }).key === (nextValue as { type: unknown; key: unknown }).key) {
              const typeName = getComponentNameFromType((nextValue as { type: unknown }).type) || "…";
              const line = "\xA0\xA0".repeat(indent) + key;
              const desc = "<" + typeName + " … />";
              properties.push([REMOVED + line, desc], [ADDED + line, desc]);
              isDeeplyEqual = false;
              continue;
            }
          } else {
            const prevKind = Object.prototype.toString.call(prevValue);
            const nextKind = Object.prototype.toString.call(nextValue);
            if (prevKind === nextKind && (nextKind === "[object Object]" || nextKind === "[object Array]")) {
              const entry: [string, string] = [UNCHANGED + "\xA0\xA0".repeat(indent) + key, nextKind === "[object Array]" ? "Array" : ""];
              properties.push(entry);
              const prevLength = properties.length;
              const nestedEqual = addObjectDiffToProperties(prevValue, nextValue, properties, indent + 1);
              if (!nestedEqual) {
                isDeeplyEqual = false;
              } else if (prevLength === properties.length) {
                entry[1] = "Referentially unequal but deeply equal objects. Consider memoization.";
              }
              continue;
            }
          }
        } else if (typeof prevValue === "function" && typeof nextValue === "function" && prevValue.name === nextValue.name && prevValue.length === nextValue.length) {
          const prevSrc = Function.prototype.toString.call(prevValue);
          const nextSrc = Function.prototype.toString.call(nextValue);
          if (prevSrc === nextSrc) {
            let desc;
            if (nextValue.name === "") {
              desc = "() => {}";
            } else {
              desc = nextValue.name + "() {}";
            }
            properties.push([UNCHANGED + "\xA0\xA0".repeat(indent) + key, desc + " Referentially unequal function closure. Consider memoization."]);
            continue;
          }
        }
        addValueToProperties(key, prevValue, properties, indent, REMOVED);
        addValueToProperties(key, nextValue, properties, indent, ADDED);
        isDeeplyEqual = false;
      }
    } else {
      properties.push([ADDED + "\xA0\xA0".repeat(indent) + key, "…"]);
      isDeeplyEqual = false;
    }
    nextPropertiesChecked++;
  }
  return isDeeplyEqual;
}