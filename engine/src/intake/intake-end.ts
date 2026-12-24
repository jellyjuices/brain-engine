import { escapeRegex } from "../../shared/regex/index.ts";
import { namesOf, subjectsNamed } from "../capture/file.ts";
import { typedMentions } from "../capture/typed.ts";
import { type Note, typeOf } from "../core/notes.ts";
import { fresh, LINKABLE, readSession, rel, type SessionChange, writeSession } from "./subjects.ts";

const LINK = /\[[^\]]*\]\([^)]*\)/g;

export function linkKnownNames(notes: Note[], text: string, fromPath: string): string {
  let out = text;
  const mentions = typedMentions(notes, text);
  for (const { name, note } of mentions) {
    const target = rel(fromPath, note.path);
    const parts = out.split(new RegExp(`(${LINK.source})`));
    const at = parts.findIndex((p, i) => i % 2 === 0 && p.includes(`@${name}`));
    if (at === -1) continue;
    parts[at] = parts[at].replace(new RegExp(`@${escapeRegex(name)}`, "g"), `[${name}](${target})`);
    out = parts.join("");
  }
  for (const note of subjectsNamed(notes, out).filter((n) => LINKABLE.includes(typeOf(n) ?? ""))) {
    const target = rel(fromPath, note.path);
    if (out.includes(`(${target})`)) continue;
    for (const name of namesOf(note).sort((a, b) => b.length - a.length)) {
      const re = new RegExp(`(^|[^\\p{L}\\p{N}])(${escapeRegex(name)})(?![\\p{L}\\p{N}])`, "iu");
      const parts = out.split(new RegExp(`(${LINK.source})`));
      const at = parts.findIndex((p, i) => i % 2 === 0 && re.test(p));
      if (at === -1) continue;
      parts[at] = parts[at].replace(re, (_m, pre: string, hit: string) => `${pre}[${hit}](${target})`);
      out = parts.join("");
      break;
    }
  }
  return out;
}


export interface EndSummary {
  new: { name: string; type: string; path: string }[];
  lines: string[];
  todos: number;
  unfiled: { name: string; path: string; answers: number }[];
  text: string[];
}

function unfiledSubjects(changes: SessionChange[]): EndSummary["unfiled"] {
  const filed = new Set(changes.filter((c) => c.kind !== "named").map((c) => c.path));
  const named = changes.filter((c) => c.kind === "named" && !filed.has(c.path));
  return [...new Set(named.map((c) => c.path))].map((path) => {
    const hits = named.filter((c) => c.path === path);
    return { name: hits[0].subject, path, answers: hits.length };
  });
}

export function endSummary(root: string, opts: { keep?: boolean } = {}): EndSummary {
  const session = readSession(root);
  const news = session.changes.filter((c) => c.kind === "new").map((c) => ({ name: c.subject, type: c.type ?? "", path: c.path }));
  const lines = session.changes.filter((c) => c.kind === "relation").map((c) => c.text);
  const facts = session.changes.filter((c) => c.kind === "fact").length;
  const todos = session.changes.filter((c) => c.kind === "todo").length;
  const text: string[] = [];
  if (news.length) text.push(`New: ${news.map((n) => `${n.name} (${n.type})`).join(", ")}${lines.length ? ", " + lines.join(" ") : "."}`);
  else if (lines.length) text.push(lines.join(" "));
  if (facts) text.push(`${facts} fact${facts === 1 ? "" : "s"} added to subject notes.`);
  if (todos) text.push(`${todos} to-do${todos === 1 ? "" : "s"} filed in subject notes. None in the inbox.`);
  if (text.length) text.push("To fix one, edit its note or tell me. To put back the last change, use undo. To remove a new note, move it to .archive/.");
  else text.push("No new subjects, facts or to-dos this session.");
  const unfiled = unfiledSubjects(session.changes);
  if (unfiled.length)
    text.push(
      `Named, with nothing added to the note: ${unfiled.map((u) => `${u.name} (${u.path}, ${u.answers} answer${u.answers === 1 ? "" : "s"})`).join(", ")}. Before you sum up, read those answers again. Add what is new about each with brain intake fact <note> "…".`,
    );
  if (!opts.keep) writeSession(root, fresh());
  return { new: news, lines, todos, unfiled, text };
}
