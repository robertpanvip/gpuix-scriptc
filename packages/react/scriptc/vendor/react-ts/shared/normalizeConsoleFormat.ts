export default function normalizeConsoleFormat(formatString: string, args: ReadonlyArray<unknown>, firstArg: number): string {
  let j = firstArg;
  let normalizedString = "";
  let last = 0;
  for (let i = 0; i < formatString.length - 1; i++) {
    if (formatString.charCodeAt(i) !== 37) {
      continue;
    }
    switch (formatString.charCodeAt(++i)) {
      case 79:
      case 99:
      case 100:
      case 102:
      case 105:
      case 111:
      case 115:
        {
          if (j < args.length) {
            j++;
          } else {
            normalizedString += formatString.slice(last, last = i) + "%";
          }
        }
    }
  }
  normalizedString += formatString.slice(last, formatString.length);
  while (j < args.length) {
    if (normalizedString !== "") {
      normalizedString += " ";
    }
    normalizedString += typeof args[j] === "string" ? "%s" : "%o";
    j++;
  }
  return normalizedString;
}