import { type SortSubject, subjectsNamed } from "../../shared/sort/index.ts";
import type { Note } from "../core/notes.ts";
import { isSubject } from "../reports/card.ts";
import { sortSubjects } from "../sort/guess.ts";

const MAX_SUBJECTS = 300;
const GENERAL = "areas/general.md";

export const isPrivate = (path: string) => path.startsWith("me/");

export const subjectPaths = (notes: readonly Note[]) => notes.filter((n) => isSubject(n) && !isPrivate(n.path)).map((n) => n.path);

export function subjectsFor(notes: readonly Note[], text: string, except?: string): SortSubject[] {
  const real = new Set(subjectPaths(notes));
  const open = sortSubjects(notes).filter((s) => s.path !== except && real.has(s.path));
  const named = subjectsNamed(open, text).slice(0, MAX_SUBJECTS);
  const general = open.find((s) => s.path === GENERAL);
  return general && !named.includes(general) ? [...named, general] : named;
}

function subjectLine(s: SortSubject): string {
  const aliases = s.aliases.length ? ` | also: ${s.aliases.join(", ")}` : "";
  return `${s.path} | ${s.type} | ${s.title}${aliases}`;
}

export const subjectsBlock = (subjects: readonly SortSubject[]) => `<subjects>\n${subjects.map(subjectLine).join("\n")}\n</subjects>`;

export function fenced(text: string, tags: readonly string[]): string {
  return text.trim().replace(new RegExp(`<(?=\\/?\\s*(${tags.join("|")})\\b)`, "gi"), "&lt;");
}
