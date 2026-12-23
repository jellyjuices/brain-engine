import { appendToSection, closedLine, NOTES_HEADING, SEP } from "@shared/line/index.ts";

function entryLine(date: string, text: string): string {
  const [first = "", ...rest] = text.replace(/\r\n?/g, "\n").trim().split("\n");
  const under = rest.map((line) => (line.trim() ? `  ${line.trimEnd()}` : ""));
  return [`- ${date}${SEP}${first.trim()}`, ...under].join("\n");
}

export function withAnswer(body: string, text: string, date: string, closes: string): string {
  const lines = appendToSection(body, NOTES_HEADING, entryLine(date, text)).split("\n");
  const at = lines.indexOf(closes, lines.indexOf(NOTES_HEADING));
  const closed = closedLine(closes, date);
  if (at !== -1 && closed) lines[at] = closed;
  return lines.join("\n");
}
