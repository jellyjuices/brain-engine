import { appendToSection, closedLine, entryLine, NOTES_HEADING } from "@shared/line/index.ts";

export function withAnswer(body: string, text: string, date: string, closes: string): string {
  const lines = appendToSection(body, NOTES_HEADING, entryLine(date, text, true)).split("\n");
  const at = lines.indexOf(closes, lines.indexOf(NOTES_HEADING));
  const closed = closedLine(closes, date);
  if (at !== -1 && closed) lines[at] = closed;
  return lines.join("\n");
}
