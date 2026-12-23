import { formatTodoLine, newTodoLine, type PlacedLine, rowIndentOf, type TargetLines, updateTodo } from "../../shared/line/index.ts";
import { onlyMatch } from "./goal-note.ts";

export interface RowInput {
  text: string;
  was?: string;
}

interface PlannedRow {
  text: string;
  from?: PlacedLine;
}

const ROW_INDENT = "  ";

export const newRowLine = (text: string) => `${ROW_INDENT}${newTodoLine({ text })}`;

export function retexted(line: string, { todo }: PlacedLine, text: string): string {
  return todo.text === text ? line : `${rowIndentOf(line)}${formatTodoLine(updateTodo(todo, { text }))}`;
}

function planRows(target: TargetLines, open: PlacedLine[], rows: RowInput[]): PlannedRow[] {
  const free = [...open];
  const claim = (words: string): PlacedLine | undefined => {
    const at = free.findIndex(({ todo }) => todo.text === words);
    return at === -1 ? undefined : free.splice(at, 1)[0];
  };
  const claimed = (was: string) => claim(was) ?? onlyMatch<PlacedLine>([], "open row", was, ` in "${target.todo.text}"`);
  const named = rows.map(({ was }) => (was === undefined ? undefined : claimed(was)));
  return rows.map(({ text, was }, i) => ({ text, from: was === undefined ? claim(text) : named[i] }));
}

export function layRows(lines: string[], target: TargetLines, rows: RowInput[]): string[] {
  const open = target.rows.filter(({ todo }) => !todo.done);
  const planned = planRows(target, open, rows);
  const slots = planned.flatMap(({ from }) => from?.at ?? []).sort((a, b) => a - b);
  const laid = new Map(open.map((row): [number, string[]] => [row.at, []]));
  let waiting: string[] = [];
  let last: string[] | undefined;
  for (const { text, from } of planned) {
    if (!from) {
      (last ?? waiting).push(newRowLine(text));
      continue;
    }
    last = [...waiting, retexted(lines[from.at], from, text)];
    waiting = [];
    laid.set(slots.shift()!, last);
  }
  const end = target.rows.at(-1)?.at ?? target.at;
  if (waiting.length) laid.set(end, [...(laid.get(end) ?? [lines[end]]), ...waiting]);
  return lines.flatMap((line, at) => laid.get(at) ?? [line]);
}
