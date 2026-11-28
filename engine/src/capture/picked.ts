import { isTagWord, lineWithoutTag, lineWithTag, tagsInLine } from "../../shared/tags/index.ts";
import { DIRS, folderOf, type Note, typeOf } from "../core/notes.ts";

export interface Picks {
  about?: string[];
  people?: string[];
}

export const GENERAL = "areas/general.md";

const textList = (x: unknown): string[] => (Array.isArray(x) ? x.filter((s): s is string => typeof s === "string") : []);

const isFiled = (n: Note | undefined): n is Note => !!n && folderOf(n) !== "inbox" && folderOf(n) !== DIRS.archive && typeOf(n) !== "Capture";

export function withPickedTags(text: string, tags: string[] = []): string {
  return tags.filter(isTagWord).reduce(lineWithTag, text);
}

export const withoutTags = (text: string) => tagsInLine(text).reduce((t, tag) => lineWithoutTag(t, tag.slug), text);

export function pickedHome(notes: Note[], p: Picks): { target?: Note; with: string[]; re: string[] } {
  const byPath = new Map(notes.map((n) => [n.path, n]));
  const about = textList(p.about).map((x) => byPath.get(x)).filter(isFiled);
  const people = textList(p.people).map((x) => byPath.get(x)).filter(isFiled).filter((n) => typeOf(n) === "Person");
  const target = about[0] ?? people[0];
  const others = (list: Note[]) => list.filter((n) => n !== target).map((n) => n.path);
  return { target, with: others(people), re: others(about) };
}
