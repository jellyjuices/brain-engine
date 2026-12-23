import { posix } from "node:path";
import { DIRS, folderOf, type Note, titleOf, typeOf } from "../core/notes.ts";
import { loadAll } from "../core/files.ts";
import { SUBJECT_TYPES } from "./card.ts";
import { hasTie, isPerson, type NameWords, nameWords, namesIn, plainText, withoutSplitTails } from "./names.ts";

export const MAX_WARN_LINES = 10;
const NOTES_NEEDED = 3;
const NOTES_NEEDED_WITH_TIE = 2;
const MENTION_TYPES = ["Person", "Group", "Place", "Thing", "Topic", "Project"];
const filed = (n: Note) => folderOf(n) !== "inbox" && folderOf(n) !== DIRS.archive && folderOf(n) !== "journal";

const reEsc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function unlinkedMentions(notes: Note[]): [string, string][] {
  const subjects = notes.filter((n) => filed(n) && MENTION_TYPES.includes(typeOf(n) ?? "") && titleOf(n).trim().length >= 3);
  const out: [string, string][] = [];
  for (const n of notes.filter(filed)) {
    const text = plainText(n.body);
    for (const note of subjects) {
      if (note.path === n.path || n.links.includes(note.path)) continue;
      const title = titleOf(note).trim();
      if (new RegExp(`(?<![\\p{L}\\p{N}])${reEsc(title)}(?![\\p{L}\\p{N}])`, "u").test(text)) out.push([n.path, `${posix.basename(n.path)} mentions ${title}, not linked.`]);
    }
  }
  return out.slice(0, MAX_WARN_LINES);
}

export interface Mention {
  name: string;
  notes: string[];
}

export function knownNames(notes: Note[]): Set<string> {
  const known = new Set<string>();
  for (const note of notes) {
    if (folderOf(note) === "inbox") continue;
    const title = titleOf(note);
    const aliases = Array.isArray(note.meta.aliases) ? note.meta.aliases.map(String) : [];
    for (const line of [title, title.split(",")[0], posix.basename(note.path, ".md").replace(/-/g, " "), ...aliases]) known.add(line.trim().toLowerCase());
    if (typeOf(note) === "Person") known.add(title.split(/[\s,]+/)[0].toLowerCase());
  }
  return known;
}

const isSubjectType = (n: Note) => SUBJECT_TYPES.includes(typeOf(n) ?? "");

interface Seen {
  paths: Set<string>;
  text: string;
}

const wordsOf = (root: string | undefined, notes: Note[]) => nameWords(root, notes.map((n) => n.body));

function collectNames(notes: Note[], words: NameWords): Map<string, Seen> {
  const known = knownNames(notes);
  const seen = new Map<string, Seen>();
  for (const note of notes) {
    if (!filed(note) || !isSubjectType(note)) continue;
    const names = namesIn(note.body, words).filter((name) => !known.has(name.toLowerCase()));
    for (const name of withoutSplitTails(names)) {
      const entry = seen.get(name) ?? { paths: new Set<string>(), text: "" };
      if (!entry.paths.has(note.path)) entry.text += `\n${plainText(note.body)}`;
      entry.paths.add(note.path);
      seen.set(name, entry);
    }
  }
  return seen;
}

function worthNote(name: string, text: string, places: number): boolean {
  return isPerson(name, text) && places >= (hasTie(name, text) ? NOTES_NEEDED_WITH_TIE : NOTES_NEEDED);
}

const mention = (name: string, seen: Seen): Mention => ({ name, notes: [...seen.paths].sort() });

export function peopleToAdd(notes: Note[], root?: string): Mention[] {
  return [...collectNames(notes, wordsOf(root, notes)).entries()]
    .filter(([name, seen]) => worthNote(name, seen.text, seen.paths.size))
    .map(([name, seen]) => mention(name, seen))
    .sort((a, b) => b.notes.length - a.notes.length || a.name.localeCompare(b.name));
}

export function peopleAgain(root: string, text: string, notes = loadAll(root)): Mention[] {
  const words = wordsOf(root, notes);
  const used = collectNames(notes, words);
  const known = knownNames(notes);
  const names = withoutSplitTails([...new Set(namesIn(text, words))]).filter((x) => !known.has(x.toLowerCase()));
  return names.flatMap((name) => {
    const seen = used.get(name);
    return seen && worthNote(name, `${seen.text}\n${text}`, seen.paths.size + 1) ? [mention(name, seen)] : [];
  });
}
