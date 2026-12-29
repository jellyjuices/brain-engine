import { readFileSync } from "node:fs";
import { join } from "node:path";
import { bodyWithTag, isTagWord, noteTags, tagSlug } from "../shared/tags/index.ts";
import { loadAll, writeAtomic } from "../src/core/files.ts";
import { changeFiles } from "../src/core/log.ts";
import { folderOf, parse, tagsOf, typeOf, type Meta, type Note } from "../src/core/notes.ts";
import { editedText } from "./goals/front-matter.ts";
import { sayResult } from "./report.ts";

export interface TagsChange {
  path: string;
  what: string;
}

export interface TagsResult {
  changes: TagsChange[];
  kept: TagsChange[];
  wrote: boolean;
}

interface Edit extends TagsChange {
  text?: string;
}

const ENTRY = /^(["']?)tags\1[ \t]*:(?:[^#\n]*?)([ \t]+#.*)?\n(?:(?:[ \t]+|- )[^#\n]*\n)*/m;

function readByCode(n: Note, tag: string): boolean {
  if (tagSlug(tag) === "reference") return true;
  return tagSlug(tag) === "intake" && (typeOf(n) === "Capture" || folderOf(n) === "me");
}

function withTagsEntry(plain: string, kept: string[]): string {
  const end = plain.indexOf("\n---", 4) + 1;
  const entry = (_: string, _quote: string, comment = "") =>
    kept.length ? `tags: [${kept.join(", ")}]${comment}\n` : comment && `${comment.trim()}\n`;
  return plain.slice(0, end).replace(ENTRY, entry) + plain.slice(end);
}

function rewritten(raw: string, note: Note, moved: string[], kept: string[]): string | undefined {
  const body = moved.reduce(bodyWithTag, note.body);
  const meta: Meta = { ...note.meta, tags: kept };
  if (!kept.length) delete meta.tags;
  const plain = raw.replace(/\r\n/g, "\n");
  const front = withTagsEntry(plain, kept);
  const given = raw === plain ? front : front.replace(/\n/g, "\r\n");
  const text = editedText(given, { ...note, meta }, {}, body);
  if (text === undefined) return undefined;
  const written = new Set(noteTags(parse(text).body).map((t) => t.slug));
  return moved.every((t) => written.has(tagSlug(t))) ? text : undefined;
}

const hashed = (tags: string[]) => tags.map((t) => `#${t.replace(/^#+/, "")}`).join(" ");

function noteEdits(root: string, note: Note): Edit[] {
  const { path } = note;
  const all = tagsOf(note);
  const moved = all.filter((t) => !readByCode(note, t) && isTagWord(t));
  const odd = all.filter((t) => !readByCode(note, t) && !isTagWord(t));
  const left = odd.length
    ? [
        {
          path,
          what: `${odd.join(", ")} stays in \`tags:\`, because it is not a tag. Change it by hand`,
        },
      ]
    : [];
  if (!moved.length) return left;
  const text = rewritten(
    readFileSync(join(root, path), "utf8"),
    note,
    moved,
    all.filter((t) => !moved.includes(t)),
  );
  if (text === undefined)
    return [
      {
        path,
        what: "stays, because this command cannot change the form of this note. Change it by hand",
      },
      ...left,
    ];
  return [
    { path, what: `\`tags:\` ${moved.join(", ")} becomes ${hashed(moved)} in the text`, text },
    ...left,
  ];
}

const brokenEdit = (n: Note): Edit => ({
  path: n.path,
  what: `skipped, because its front matter is not valid YAML. Fix it, then run this again (${n.error})`,
});

function plan(root: string): Edit[] {
  return loadAll(root).flatMap((note) => {
    if (!note.error) return noteEdits(root, note);
    return /^tags[ \t]*:/m.test(readFileSync(join(root, note.path), "utf8"))
      ? [brokenEdit(note)]
      : [];
  });
}

export function migrateTags(root: string, opts: { write?: boolean } = {}): TagsResult {
  const edits = plan(root);
  const ready = edits.flatMap(({ path, what, text }) =>
    text === undefined ? [] : [{ path, what, text }],
  );
  const changes = ready.map(({ path, what }) => ({ path, what }));
  const kept = edits.filter((e) => e.text === undefined).map(({ path, what }) => ({ path, what }));
  if (!opts.write || !ready.length) return { changes, kept, wrote: false };
  changeFiles(
    root,
    ready.map((e) => e.path),
    `migrate tags (${ready.length} files)`,
    () => {
      for (const { path, text } of ready) writeAtomic(join(root, path), text);
    },
  );
  return { changes, kept, wrote: true };
}

export function runTags(root: string, write: boolean, say: (s: string) => void): number {
  const result = migrateTags(root, { write });
  if (!result.changes.length) say("Nothing is left to change.");
  sayResult(result, write, say);
  return 0;
}
