import { fieldsOf, type PlacedLine, targetLinesIn, type TodoFields } from "../line/index.ts";
import type { GoalRow, GoalTarget } from "./goals.ts";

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
