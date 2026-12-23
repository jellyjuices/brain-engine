import { parseTodoLine, type TodoLine } from "./line.ts";
import { sectionRange, TARGETS_HEADING } from "./sections.ts";

export interface PlacedLine {
  at: number;
  todo: TodoLine;
}

export interface TargetLines extends PlacedLine {
  rows: PlacedLine[];
}

const ROW_INDENT = /^[ \t]+(?=- \[)/;

export function rowIndentOf(line: string): string {
  return line.match(ROW_INDENT)?.[0] ?? "";
}

function placedLines(lines: string[], isRow: boolean): PlacedLine[] {
  const [from, to] = sectionRange(lines, TARGETS_HEADING) ?? [0, 0];
  return lines.slice(from, to).flatMap((line, i) => {
    const indent = rowIndentOf(line);
    const todo = isRow === (indent !== "") ? parseTodoLine(line.slice(indent.length)) : null;
    return todo ? [{ at: from + i, todo }] : [];
  });
}

export function rowLinesIn(lines: string[]): PlacedLine[] {
  return placedLines(lines, true);
}

export function targetLinesIn(lines: string[]): TargetLines[] {
  const targets = placedLines(lines, false);
  const rows = rowLinesIn(lines);
  return targets.map((target, i) => {
    const end = targets[i + 1]?.at ?? lines.length;
    return { ...target, rows: rows.filter((row) => row.at > target.at && row.at < end) };
  });
}
