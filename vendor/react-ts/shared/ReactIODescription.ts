export function getIODescription(value: unknown): string {
  if (!__DEV__) {
    return "";
  }
  try {
    switch (typeof value) {
      case "function":
        return value.name || "";
      case "object":
        if (value === null) {
          return "";
        } else if (value instanceof Error) {
          return String(value.message);
        } else if (typeof value.url === "string") {
          return value.url;
        } else if (typeof value.href === "string") {
          return value.href;
        } else if (typeof value.src === "string") {
          return value.src;
        } else if (typeof value.currentSrc === "string") {
          return value.currentSrc;
        } else if (typeof value.command === "string") {
          return value.command;
        } else if (typeof value.request === "object" && value.request !== null && typeof value.request.url === "string") {
          return value.request.url;
        } else if (typeof value.response === "object" && value.response !== null && typeof value.response.url === "string") {
          return value.response.url;
        } else if (typeof value.id === "string" || typeof value.id === "number" || typeof value.id === "bigint") {
          return String(value.id);
        } else if (typeof value.name === "string") {
          return value.name;
        } else {
          const str = value.toString();
          if (str.startsWith("[object ") || str.length < 5 || str.length > 500) {
            return "";
          }
          return str;
        }
      case "string":
        if (value.length < 5 || value.length > 500) {
          return "";
        }
        return value;
      case "number":
      case "bigint":
        return String(value);
      default:
        return "";
    }
  } catch (x) {
    return "";
  }
}