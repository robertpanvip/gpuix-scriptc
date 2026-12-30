// @ts-nocheck
function typeName(value: unknown): string {
  if (__DEV__) {
    const hasToStringTag = typeof Symbol === "function" && Symbol.toStringTag;
    const type = hasToStringTag && (value as any)[Symbol.toStringTag] || (value as any).constructor.name || "Object";
    return type;
  }
}
function willCoercionThrow(value: unknown): boolean {
  if (__DEV__) {
    try {
      testStringCoercion(value);
      return false;
    } catch (e) {
      return true;
    }
  }
}
function testStringCoercion(value: unknown) {
  return "" + (value as any);
}
export function checkAttributeStringCoercion(value: unknown, attributeName: string): void | string {
  if (__DEV__) {
    if (willCoercionThrow(value)) {
      console.error("The provided `%s` attribute is an unsupported type %s." + " This value must be coerced to a string before using it here.", attributeName, typeName(value));
      return testStringCoercion(value);
    }
  }
}
export function checkKeyStringCoercion(value: unknown): void | string {
  if (__DEV__) {
    if (willCoercionThrow(value)) {
      console.error("The provided key is an unsupported type %s." + " This value must be coerced to a string before using it here.", typeName(value));
      return testStringCoercion(value);
    }
  }
}
export function checkPropStringCoercion(value: unknown, propName: string): void | string {
  if (__DEV__) {
    if (willCoercionThrow(value)) {
      console.error("The provided `%s` prop is an unsupported type %s." + " This value must be coerced to a string before using it here.", propName, typeName(value));
      return testStringCoercion(value);
    }
  }
}
export function checkOptionStringCoercion(value: unknown, propName: string): void | string {
  if (__DEV__) {
    if (willCoercionThrow(value)) {
      console.error("The provided `%s` option is an unsupported type %s." + " This value must be coerced to a string before using it here.", propName, typeName(value));
      return testStringCoercion(value);
    }
  }
}
export function checkCSSPropertyStringCoercion(value: unknown, propName: string): void | string {
  if (__DEV__) {
    if (willCoercionThrow(value)) {
      console.error("The provided `%s` CSS property is an unsupported type %s." + " This value must be coerced to a string before using it here.", propName, typeName(value));
      return testStringCoercion(value);
    }
  }
}
export function checkHtmlStringCoercion(value: unknown): void | string {
  if (__DEV__) {
    if (willCoercionThrow(value)) {
      console.error("The provided HTML markup uses a value of unsupported type %s." + " This value must be coerced to a string before using it here.", typeName(value));
      return testStringCoercion(value);
    }
  }
}
export function checkFormFieldValueStringCoercion(value: unknown): void | string {
  if (__DEV__) {
    if (willCoercionThrow(value)) {
      console.error("Form field values (value, checked, defaultValue, or defaultChecked props)" + " must be strings, not %s." + " This value must be coerced to a string before using it here.", typeName(value));
      return testStringCoercion(value);
    }
  }
}