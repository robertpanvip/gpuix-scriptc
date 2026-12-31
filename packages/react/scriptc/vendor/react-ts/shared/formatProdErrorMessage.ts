function formatProdErrorMessage(code: number | string): string {
  let url = "https://react.dev/errors/" + code;
  if (arguments.length > 1) {
    url += "?args[]=" + encodeURIComponent(arguments[1]);
    for (let i = 2; i < arguments.length; i++) {
      url += "&args[]=" + encodeURIComponent(arguments[i]);
    }
  }
  return `Minified React error #${code}; visit ${url} for the full message or ` + "use the non-minified dev environment for full errors and additional " + "helpful warnings.";
}
export default formatProdErrorMessage;