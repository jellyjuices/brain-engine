import { fieldsOf, type PlacedLine, sectionRange, targetLinesIn, type TodoFields } from "../line/index.ts";
import type { GoalHistoryEntry, GoalRow, GoalTarget } from "./goals.ts";

const WINS_HEADING = "# Wins";
const DATED_LINE = /^- (\d{4}-\d{2}-\d{2}) · (.+)$/;

function keptFields(line: PlacedLine): TodoFields | undefined {
  const fields = fieldsOf(line.todo);
  return fields.dropped ? undefined : fields;
}

const wordsOf = ({ text, done, doneAt }: TodoFields): GoalRow => ({ text, done, ...(doneAt && { doneAt }) });

const rowsOf = (lines: PlacedLine[]): GoalRow[] => lines.map(keptFields).filter((fields) => fields !== undefined).map(wordsOf);

export function targetsIn(body: string, path: string): GoalTarget[] {
  return targetLinesIn(body.split("\n")).flatMap((line) => {
    const fields = keptFields(line);
    if (!fields) return [];
    return [{ ...wordsOf(fields), ...(fields.due && { due: fields.due }), path, goal: path, rows: rowsOf(line.rows) }];
  });
}

export const rowWords = (target: string, row: string) => `${target}: ${row}`;

export function leadOf(targets: GoalTarget[]): string | undefined {
  const target = targets.find((step) => !step.done);
  const row = target?.rows.find((step) => !step.done);
  return target && row ? rowWords(target.text, row.text) : target?.text;
}

function hitsOf(target: GoalTarget): GoalHistoryEntry[] {
  const own: GoalHistoryEntry[] = target.done ? [{ date: target.doneAt ?? "", text: target.text, kind: "target" }] : [];
  const ticked = target.rows.filter((row) => row.done);
  return [...own, ...ticked.map((row): GoalHistoryEntry => ({ date: row.doneAt ?? "", text: rowWords(target.text, row.text), kind: "row" }))];
}

function winLinesIn(body: string): GoalHistoryEntry[] {
  const lines = body.split("\n");
  const [from, to] = sectionRange(lines, WINS_HEADING) ?? [0, 0];
  return lines.slice(from, to).flatMap((line) => {
    const [, date, text] = line.match(DATED_LINE) ?? [];
    return date && text ? [{ date, text: text.trim(), kind: "win" as const }] : [];
  });
}

export function historyIn(body: string, targets: GoalTarget[]): GoalHistoryEntry[] {
  return [...targets.flatMap(hitsOf), ...winLinesIn(body)].sort((a, b) => b.date.localeCompare(a.date));
}
