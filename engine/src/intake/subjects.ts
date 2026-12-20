import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { addNoteLine } from "../todos/todos.ts";
import { type Note, titleOf, today } from "../core/notes.ts";
import { loadAll, writeAtomic, writeNote } from "../core/files.ts";
import { findNote } from "../reports/find.ts";
import { guessKind, knownNames, namesIn, secondMentions } from "../reports/mentions.ts";
import { lowerWords } from "../reports/names.ts";
import { change } from "../todos/undo.ts";

const SESSION_FILE = ".reports/intake-session.json";
export const SUBJECT_KINDS = ["Person", "Group", "Place", "Thing", "Topic"] as const;
export const LINKABLE = ["Person", "Group", "Place", "Thing", "Topic", "Project", "Event"];
export const HEADING_OF: Record<string, string> = { Person: "# People", Group: "# Groups", Project: "# Projects", Place: "# Places", Thing: "# Things", Topic: "# Topics" };

export interface SessionChange {
  kind: "new" | "relation" | "fact" | "todo" | "named";
  subject: string;
  type?: string;
  text: string;
  path: string;
}

export interface SessionState {
  date: string;
  asked: string[];
  offered: string[];
  changes: SessionChange[];
}

export const fresh = (): SessionState => ({ date: today(), asked: [], offered: [], changes: [] });

export function readSession(root: string): SessionState {
  const full = join(root, SESSION_FILE);
  if (!existsSync(full)) return fresh();
  try {
    const session = JSON.parse(readFileSync(full, "utf8")) as SessionState;
    return session.date === today() ? { ...fresh(), ...session } : fresh();
  } catch {
    return fresh();
  }
}

export function writeSession(root: string, s: SessionState): void {
  mkdirSync(dirname(join(root, SESSION_FILE)), { recursive: true });
  writeAtomic(join(root, SESSION_FILE), JSON.stringify(s, null, 2) + "\n");
}

export function record(root: string, c: SessionChange): void {
  const session = readSession(root);
  writeSession(root, { ...session, changes: [...session.changes, c] });
}

const key = (name: string) => name.trim().toLowerCase();

export interface Prompts {
  ask?: { name: string; question: string; kind: string };
  offers: { name: string; prompt: string; kind?: string }[];
}

function questionFor(name: string, text: string): string {
  if (/\b(project|working on|building|launch|client|contract|pitch|part in)\b/i.test(text)) return `What is your part in ${name}?`;
  return guessKind(name) === "Person" ? `Who is ${name} to you?` : `What is ${name}?`;
}

export function intakePrompts(root: string, text: string, notes = loadAll(root)): Prompts {
  const session = readSession(root);
  const known = knownNames(notes);
  const again = secondMentions(root, text, notes);
  const againKeys = new Set(again.map((m) => key(m.name)));
  const offers = again.filter((m) => !session.offered.includes(key(m.name))).map((m) => ({ name: m.name, prompt: `${m.name} came up again. Make a note?`, kind: m.suggest }));
  const lower = lowerWords([...notes.map((n) => n.body), text]);
  const unknown = [...new Set(namesIn(text, lower))].filter((n) => !known.has(key(n)) && !againKeys.has(key(n)) && !session.asked.includes(key(n)));
  const ask = unknown[0] ? { name: unknown[0], question: questionFor(unknown[0], text), kind: guessKind(unknown[0]) ?? "" } : undefined;
  writeSession(root, { ...session, asked: ask ? [...session.asked, key(ask.name)] : session.asked, offered: [...session.offered, ...offers.map((o) => key(o.name))] });
  return { ask, offers };
}

export const rel = (from: string, to: string) => posix.relative(posix.dirname(from), to);
export const label = (n: Note) => titleOf(n).split(",")[0];

export function addSubjectFact(root: string, into: string, text: string): string {
  const note = findNote(loadAll(root), into);
  if (!note) throw new Error(`No note matches "${into}".`);
  change(root, note.path, `intake: fact added to ${note.path}`, () => addNoteLine(root, note.path, text));
  record(root, { kind: "fact", subject: titleOf(note), text: text.trim(), path: note.path });
  return note.path;
}

export function setRole(root: string, subject: string, about: string, role: string): string {
  const notes = loadAll(root);
  const note = findNote(notes, subject);
  const target = findNote(notes, about);
  if (!note || !target) throw new Error("Name the subject and the note it links to.");
  const link = `(${rel(note.path, target.path)})`;
  const lines = note.body.split("\n");
  const i = lines.findIndex((l) => l.startsWith("- [") && l.includes(link));
  if (i === -1) throw new Error(`${note.path} has no relation line to ${label(target)}.`);
  const head = lines[i].split(" · ")[0];
  lines[i] = role.trim() ? `${head} · ${role.trim()}` : head;
  change(root, note.path, `intake: role of ${label(note)} set`, () => writeNote(root, note.path, note.meta, lines.join("\n")));
  return note.path;
}
