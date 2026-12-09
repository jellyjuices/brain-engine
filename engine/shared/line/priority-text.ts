import { formatToken, parseToken, SEP, type Priority } from "./tokens.ts";

function priorityOfPart(part: string): Priority | undefined {
  const token = parseToken(part.trim());
  if (!token || !("value" in token) || token.key !== "priority") return undefined;
  return token.value as Priority;
}

export function withPriorityToken(text: string, priority?: Priority): string {
  const { text: bare } = splitPriorityToken(text);
  return priority ? [bare, formatToken({ key: "priority", value: priority })].join(SEP) : text;
}

export function splitPriorityToken(text: string): { text: string; priority?: Priority } {
  const [first = "", ...rest] = text.split(SEP);
  const found = rest.map(priorityOfPart);
  const priority = found.find((level) => level !== undefined);
  if (!priority) return { text };
  return { text: [first, ...rest.filter((_, i) => found[i] === undefined)].join(SEP), priority };
}
