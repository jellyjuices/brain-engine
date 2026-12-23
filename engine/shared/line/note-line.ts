import { SEP } from "./tokens.ts";

export function entryLine(date: string, text: string, whole: boolean): string {
  if (!whole) return `- ${date}${SEP}${text.replace(/\s*\n\s*/g, " ").trim()}`;
  const [first = "", ...rest] = text.replace(/\r\n?/g, "\n").trim().split("\n");
  return [`- ${date}${SEP}${first.trim()}`, ...rest.map((l) => (l.trim() ? `  ${l.trimEnd()}` : ""))].join("\n");
}
