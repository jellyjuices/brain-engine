import { fieldsOf, parseTodoLine, rowLinesIn } from "../../shared/line/index.ts";
import { type GoalTarget, rowWords } from "../../shared/todos/index.ts";
import { isGoal } from "../core/goal-note.ts";
import { goalState, isActiveGoal } from "../core/goal-state.ts";
import { DIRS, folderOf, type Note, titleOf } from "../core/notes.ts";
import { sortHits } from "../sort/hits.ts";
import { targetsOf } from "../todos/goal-steps.ts";
import { fenced } from "./subjects.ts";

export interface GoalChoice {
  path: string;
  title: string;
  targets: string[];
}

const MAX_GOALS = 60;
const WITH_TARGETS = 10;
const MAX_TARGETS = 5;
const MAX_ROWS = 3;
const MAX_WORDS = 80;
const MAX_TARGET_CHARS = 2000;

const clipped = (words: string) => (words.length > MAX_WORDS ? `${words.slice(0, MAX_WORDS - 1)}…` : words);

function targetWords(target: GoalTarget): string[] {
  const open = target.rows.filter((row) => !row.done).slice(0, MAX_ROWS);
  return open.length ? open.map((row) => rowWords(target.text, row.text)) : [target.text];
}

const openTargets = (n: Note) =>
  targetsOf(n)
    .filter((t) => !t.done)
    .slice(0, MAX_TARGETS)
    .flatMap(targetWords)
    .map(clipped);

function withinLimit(goals: readonly GoalChoice[]): GoalChoice[] {
  let left = MAX_TARGET_CHARS;
  return goals.map((goal) => ({ ...goal, targets: goal.targets.filter((words) => (left -= words.length) >= 0) }));
}

async function goalsFound(
  root: string,
  text: string,
  open: ReadonlySet<string>,
): Promise<string[]> {
  const hits = await sortHits(root, text, null);
  return [...new Set(hits.map((h) => h.entry.subject).filter((path) => open.has(path)))];
}

/** The active goals for Sort, the ones the text finds first, each found goal with its open targets. */
export async function goalsFor(
  root: string,
  notes: readonly Note[],
  text: string,
): Promise<GoalChoice[]> {
  const open = notes.filter(isActiveGoal);
  const found = await goalsFound(root, text, new Set(open.map((n) => n.path)));
  const withTargets = new Set(found.slice(0, WITH_TARGETS));
  const rank = (n: Note) => (found.includes(n.path) ? found.indexOf(n.path) : found.length);
  const goals = [...open]
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, MAX_GOALS)
    .map((n) => ({
      path: n.path,
      title: clipped(titleOf(n)),
      targets: withTargets.has(n.path) ? openTargets(n) : [],
    }));
  return withinLimit(goals);
}

function goalLine(g: GoalChoice, tags: readonly string[]): string {
  const targets = g.targets.length
    ? ` | targets: ${g.targets.map((t) => fenced(t, tags)).join("; ")}`
    : "";
  return `${g.path} | ${fenced(g.title, tags)}${targets}`;
}

export const goalsBlock = (goals: readonly GoalChoice[], tags: readonly string[]) =>
  goals.length ? `\n\n<goals>\n${goals.map((g) => goalLine(g, tags)).join("\n")}\n</goals>` : "";

export const GOAL_RULES = [
  '- Give a to-do "toward" only when it moves the owner toward a goal in the goals list. Write the goal path exactly as listed.',
  "- A goal may list its open targets. Never give a to-do that a target already says.",
];

export const goalTitlesNotDone = (notes: readonly Note[]) =>
  notes.filter((n) => isGoal(n) && goalState(n) !== "done").map(titleOf);

function linesWithoutRows(n: Note): string[] {
  const lines = n.body.split("\n");
  const rows = new Set(rowLinesIn(lines).map((row) => row.at));
  return lines.filter((_, at) => !rows.has(at));
}

export function openTodoTexts(notes: readonly Note[]): string[] {
  return notes
    .filter((n) => folderOf(n) !== DIRS.archive)
    .flatMap(linesWithoutRows)
    .map((line) => parseTodoLine(line.trim()))
    .flatMap((todo) => (todo && !todo.done ? [fieldsOf(todo).text] : []));
}
