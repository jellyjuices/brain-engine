import { goalAt } from "../core/goal-note.ts";
import { titleOf, type Note } from "../core/notes.ts";
import { appendToSection, fieldsOf, newTodoLine, type TargetLines, TARGETS_HEADING, targetLinesIn, tidyText } from "../../shared/line/index.ts";
import { onlyMatch, saveBody, type Written } from "./goal-note.ts";
import { layRows, newRowLine, retexted, type RowInput } from "./goal-target-rows.ts";

export interface TargetInput {
  text: string;
  was?: string;
  rows?: RowInput[];
}

type SavedTarget = Written & { text: string };

function wordsOf(text: string, missing: string): string {
  const words = tidyText(text);
  if (!words) throw new Error(missing);
  return words;
}

function targetNamed(lines: string[], words: string): TargetLines {
  const named = targetLinesIn(lines).filter(({ todo }) => todo.text === words && !fieldsOf(todo).dropped);
  const open = named.filter(({ todo }) => !todo.done);
  return onlyMatch(open.length ? open : named, "target", words);
}

function refuseDoubles(lines: string[], text: string, rows: RowInput[], own?: TargetLines): void {
  const twin = targetLinesIn(lines).find(({ at, todo }) => at !== own?.at && !todo.done && todo.text === text);
  if (twin) throw new Error(`This goal already has a target "${text}".`);
  const words = rows.map((row) => row.text);
  const double = words.find((word, i) => words.indexOf(word) !== i);
  if (double !== undefined) throw new Error(`Two rows read "${double}". Change the words of one.`);
}

function addedTo(note: Note, text: string, rows: RowInput[]): string {
  const renamed = rows.find((row) => row.was !== undefined);
  if (renamed) throw new Error(`"${text}" is a new target, so it has no row "${renamed.was}".`);
  const block = [newTodoLine({ text }), ...rows.map((row) => newRowLine(row.text))].join("\n");
  return appendToSection(note.body, TARGETS_HEADING, block);
}

function changedIn(lines: string[], target: TargetLines, text: string, rows?: RowInput[]): string {
  const renamed = lines.map((line, at) => (at === target.at ? retexted(line, target, text) : line));
  return (rows ? layRows(renamed, target, rows) : renamed).join("\n");
}

export function saveTarget(root: string, goal: string, input: TargetInput): SavedTarget {
  const note = goalAt(root, goal);
  const lines = note.body.split("\n");
  const text = wordsOf(input.text, "Say the words of the target.");
  const rows = input.rows?.map((row) => ({ ...row, text: wordsOf(row.text, "Say the words of each row.") }));
  const own = input.was === undefined ? undefined : targetNamed(lines, input.was);
  refuseDoubles(lines, text, rows ?? [], own);
  const body = own ? changedIn(lines, own, text, rows) : addedTo(note, text, rows ?? []);
  if (body === note.body) return { path: goal, text, line: `No change to ${text}` };
  saveBody(root, note, `target: ${text} (${goal})`, body);
  return { path: goal, text, line: own ? `Changed: ${text} · undo` : `Added ${text} to ${titleOf(note)} · undo` };
}

export function removeTarget(root: string, goal: string, was: string): SavedTarget {
  const note = goalAt(root, goal);
  const lines = note.body.split("\n");
  const target = targetNamed(lines, was);
  const gone = new Set([target.at, ...target.rows.map((row) => row.at)]);
  saveBody(root, note, `delete target: ${was} (${goal})`, lines.filter((_, at) => !gone.has(at)).join("\n"));
  return { path: goal, text: was, line: `Deleted: ${was} · undo` };
}
