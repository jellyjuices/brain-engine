import { type SortSubject, subjectsNamed } from "../../shared/sort/index.ts";
import { type Note, titleOf } from "../core/notes.ts";

export interface GoalChoice {
  path: string;
  title: string;
}
import { isSubject } from "../reports/card.ts";
import { sortSubjects } from "../sort/guess.ts";
import { withKin } from "./kin.ts";

const MAX_SUBJECTS = 300;
const GENERAL = "areas/general.md";
const BROAD = ["Area", "Topic", "Project", "Thing", "Group", "Lens"];

export const isPrivate = (path: string) => path.startsWith("me/");

const NOT_FILED_INTO = ["profile"];

function isOpenLens(n: Note): boolean {
  const slug = /^me\/([a-z]+)\.md$/.exec(n.path)?.[1];
  if (!slug || n.meta.type !== "Lens" || NOT_FILED_INTO.includes(slug)) return false;
  return n.meta.privacy !== "skip";
}

const isFileable = (n: Note) => isSubject(n) && (!isPrivate(n.path) || isOpenLens(n));

const MAX_GOALS = 60;

export const goalsFor = (notes: readonly Note[]): GoalChoice[] =>
  notes
    .filter((n) => n.path.startsWith("goals/") && n.meta.status !== "done")
    .slice(0, MAX_GOALS)
    .map((n) => ({ path: n.path, title: titleOf(n) }));

export const subjectPaths = (notes: readonly Note[]) => notes.filter(isFileable).map((n) => n.path);

export function openSubjects(notes: readonly Note[], except?: string): SortSubject[] {
  const real = new Set(subjectPaths(notes));
  return withKin(
    sortSubjects(notes).filter((s) => s.path !== except && real.has(s.path)),
    notes,
  );
}

export const namedSubjects = (notes: readonly Note[], text: string, except: string, limit: number) => subjectsNamed(openSubjects(notes, except), text).slice(0, limit);

export function subjectsFor(notes: readonly Note[], text: string, except?: string): SortSubject[] {
  const open = openSubjects(notes, except);
  const named = subjectsNamed(open, text).slice(0, MAX_SUBJECTS);
  const seen = new Set(named.map((s) => s.path));
  const broad = open.filter((s) => BROAD.includes(s.type) && !seen.has(s.path)).slice(0, Math.max(0, MAX_SUBJECTS - named.length));
  const both = [...named, ...broad];
  const general = open.find((s) => s.path === GENERAL);
  return general && !both.includes(general) ? [...both, general] : both;
}

function subjectLine(s: SortSubject): string {
  const aliases = s.aliases.length ? ` | also: ${s.aliases.join(", ")}` : "";
  return `${s.path} | ${s.type} | ${s.title}${aliases}`;
}

export const subjectsBlock = (subjects: readonly SortSubject[]) => `<subjects>\n${subjects.map(subjectLine).join("\n")}\n</subjects>`;

export function fenced(text: string, tags: readonly string[]): string {
  return text.trim().replace(new RegExp(`<(?=\\/?\\s*(${tags.join("|")})\\b)`, "gi"), "&lt;");
}
