import { subjectsNamed as namedIn, type SortSubject } from "@shared/sort/index.ts";
import { goalStateOf } from "@shared/todos/index.ts";
import { deviceSubjects, sortOnDevice, toSortSubject } from "@/lib/search/sort-on-device.ts";
import { tagsInUse } from "./capture.ts";
import { isLive, todayIso, type StoredNote } from "./model.ts";
import type { Suggestion } from "./mention.ts";

const LIMIT = 3;
const MIN_LETTERS = 3;
const MIN_NAME = 2;
const GOAL_NAMED_AS = "Project";

function settled(text: string): string {
  return text.replace(/[\p{L}\p{N}'-]+$/u, "");
}

function words(text: string): Set<string> {
  return new Set(text.toLowerCase().match(/[\p{L}\p{N}'-]+/gu) ?? []);
}

function byPaths(notes: readonly StoredNote[], paths: readonly string[]): StoredNote[] {
  const byPath = new Map(notes.map((n) => [n.path, n]));
  return paths.flatMap((path) => byPath.get(path) ?? []);
}

export function subjectsNamed(notes: StoredNote[], text: string): StoredNote[] {
  return byPaths(
    notes,
    namedIn(deviceSubjects(notes), text).map((s) => s.path),
  );
}

function readable(text: string): string | null {
  const done = settled(text);
  return done.replace(/\W/g, "").length < MIN_LETTERS ? null : done;
}

function clearPaths(done: string, notes: StoredNote[], subjects?: SortSubject[]): string[] {
  const guess = sortOnDevice(done, notes, MIN_NAME, subjects);
  const clear =
    guess.how === "named" || guess.how === "learned" || (guess.how === "near" && guess.sure);
  return guess.into && clear ? [guess.into, ...guess.re, ...guess.people] : [];
}

export function homeGuesses(notes: StoredNote[], text: string): Suggestion[] {
  const done = readable(text);
  if (!done) return [];
  const subjects: Suggestion[] = byPaths(notes, clearPaths(done, notes)).map((n) => ({
    key: n.path,
    kind: "subject",
    type: n.type,
    title: n.title,
    value: n.path,
  }));
  const said = words(done);
  const tags: Suggestion[] = tagsInUse(notes)
    .filter((t) => t.length >= MIN_LETTERS && said.has(t.toLowerCase()))
    .map((t) => ({ key: `tag:${t}`, kind: "tag", title: t, value: t }));
  return [...subjects, ...tags].slice(0, LIMIT);
}

function isActiveGoal(n: StoredNote): boolean {
  if (n.type !== "Goal" || !isLive(n)) return false;
  return goalStateOf(n.meta.status, n.meta.back, todayIso()) === "active";
}

function goalChip(n: StoredNote): Suggestion {
  return { key: `goal:${n.path}`, kind: "goal", type: n.type, title: n.title, value: n.path };
}

export function activeGoalChip(notes: StoredNote[], path: string): Suggestion | undefined {
  const note = byPaths(notes, [path]).find(isActiveGoal);
  return note && goalChip(note);
}

export function goalGuesses(notes: StoredNote[], text: string): Suggestion[] {
  const done = readable(text);
  if (!done) return [];
  const goals = notes
    .filter(isActiveGoal)
    .map((n) => ({ ...toSortSubject(n), type: GOAL_NAMED_AS }));
  return byPaths(notes, clearPaths(done, notes, goals))
    .slice(0, LIMIT)
    .map(goalChip);
}

export function bestHome(
  notes: StoredNote[],
  text: string,
  serverInto?: string,
): StoredNote | undefined {
  const named = serverInto ? byPaths(notes, [serverInto]).find(isLive) : undefined;
  if (named) return named;
  const into = sortOnDevice(text, notes).into;
  return into ? byPaths(notes, [into])[0] : undefined;
}
