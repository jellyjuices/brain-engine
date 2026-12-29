import { bodyWithoutTag, bodyWithTag, isSystemTag, lineWithoutTag, lineWithTag, noteTags, tagSlug, taggableLines, tagsInLine, type Tag } from "../../shared/tags/index.ts";
import { readNote, writeNote } from "../core/files.ts";
import { changeFiles } from "../core/log.ts";
import { frontTags, tagsOf } from "../core/notes.ts";

export interface TagChange {
  add: string[];
  remove: string[];
}

const words = (c: TagChange) => [...c.add.map((t) => `+${tagSlug(t)}`), ...c.remove.map((t) => `-${tagSlug(t)}`)].join(" ");

export function tagLine(root: string, path: string, line: string, c: TagChange): { line: string; tags: Tag[] } {
  const note = readNote(root, path);
  const lines = note.body.split("\n");
  const at = lines.indexOf(line);
  if (at === -1 || !line.trim()) throw new Error(`That line is not in ${path}.`);
  if (lines.lastIndexOf(line) !== at) throw new Error("This line shows more than once; edit it on its page.");
  if (!taggableLines(note.body).some((l) => l.at === at)) throw new Error("That line is inside a code block. It can't take a tag.");
  let next = c.remove.reduce(lineWithoutTag, line);
  next = c.add.reduce(lineWithTag, next);
  if (next !== line) {
    lines[at] = next;
    changeFiles(root, [path], `tagged in ${path}: ${words(c)}`, () => writeNote(root, path, note.meta, lines.join("\n")));
  }
  return { line: next, tags: tagsInLine(next) };
}

export function tagNote(root: string, path: string, c: TagChange): { body: string; tags: Tag[] } {
  const note = readNote(root, path);
  const gone = new Set(c.remove.map(tagSlug));
  const had = frontTags(note);
  const inMeta = new Set(tagsOf(note).map(tagSlug));
  let body = c.remove.reduce(bodyWithoutTag, note.body);
  body = c.add.filter((t) => !inMeta.has(tagSlug(t)) || gone.has(tagSlug(t))).reduce(bodyWithTag, body);
  const kept = had.filter((t) => !gone.has(tagSlug(t)));
  const meta = { ...note.meta };
  if (kept.length) meta.tags = kept;
  else delete meta.tags;
  if (body !== note.body || kept.length !== had.length) {
    changeFiles(root, [path], `tagged ${path}: ${words(c)}`, () => writeNote(root, path, meta, body));
  }
  return { body, tags: noteTags(body, kept.filter(isSystemTag)) };
}
