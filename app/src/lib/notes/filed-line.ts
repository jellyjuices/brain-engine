import { NOTES_HEADING, SEP, sectionRange } from "@shared/line/index.ts";

const FILED = /^- (\d{4}-\d{2}-\d{2})( · .+)$/u;

export interface FiledLine {
  line: string;
  date: string;
  text: string;
}

function describe(line: string): FiledLine | undefined {
  const match = line.match(FILED);
  if (!match) return undefined;
  const rest = match[2]!.slice(SEP.length);
  const parts = rest.split(SEP);
  const head = parts[0];
  if (
    head !== undefined &&
    (head === "feeling" || head === "open" || /^done \d{4}-\d{2}-\d{2}$/.test(head))
  ) {
    parts.shift();
  }
  return { line, date: match[1]!, text: parts.join(SEP) };
}

export function filedLinesIn(body: string): Map<string, FiledLine> {
  const lines = body.split("\n");
  const range = sectionRange(lines, NOTES_HEADING);
  const found = new Map<string, FiledLine>();
  for (const line of range ? lines.slice(range[0], range[1]) : []) {
    const filed = describe(line);
    if (filed) found.set(line, filed);
  }
  return found;
}

export function withoutFiledLine(body: string, line: string): string | undefined {
  const lines = body.split("\n");
  const range = sectionRange(lines, NOTES_HEADING);
  const at = range ? lines.indexOf(line, range[0]) : -1;
  if (!range || at === -1 || at >= range[1]) return undefined;
  lines.splice(at, 1);
  return lines.join("\n");
}
