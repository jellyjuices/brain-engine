export type Origin = "you" | "helper" | "file";

const BY_MODEL_RE = /\u00b7 by .+$/;
const SOURCE_LINK_RE = /\[.+?\]\((?:\.\.\/)*sources\//;

export function originOf(line: string): Origin {
  if (BY_MODEL_RE.test(line)) {
    return "helper";
  }
  if (SOURCE_LINK_RE.test(line)) {
    return "file";
  }
  return "you";
}

export function buildChanges(
  history: { date: string; text: string; path: string }[],
): { lines: { date: string; text: string; path: string; origin: Origin }[]; since: string; after: number } {
  const lines = history.map((h) => ({
    date: h.date,
    text: h.text,
    path: h.path,
    origin: originOf(h.text),
  }));

  let since = "";
  for (const line of lines) {
    if (line.origin === "you") {
      since = line.date;
      break;
    }
  }

  let after = 0;
  if (since) {
    for (const line of lines) {
      if (line.date === since) {
        break;
      }
      if (line.origin !== "you") {
        after++;
      }
    }
  }

  return { lines, since, after };
}
