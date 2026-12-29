import { tagLine, tagNote } from "../../capture/tags.ts";
import { hiddenJson } from "../../core/ai-view.ts";
import { openIndex } from "../../core/search.ts";
import type { TagCount, TagListResponse, TagsResponse } from "../api-types.ts";
import { HttpError } from "../server-auth.ts";
import { afterWrite, asUserError, type Ctx, existingNote, safeNotePath, text, textList } from "../server-context.ts";

export function tagsRoute(c: Ctx): TagsResponse {
  const path = safeNotePath(text(c.body.path, "path")!, true);
  const change = { add: textList(c.body.add, "add") ?? [], remove: textList(c.body.remove, "remove") ?? [] };
  if (!change.add.length && !change.remove.length) throw new HttpError(400, `Send a tag in "add" or "remove".`);
  const line = text(c.body.line, "line", false);
  if (!existsOrNull(c.root, path)) throw new HttpError(400, `No note at ${path}.`);
  if (line !== undefined) return afterWrite(c.root, () => asUserError(() => ({ path, ...tagLine(c.root, path, line, change) })));
  return afterWrite(c.root, () => asUserError(() => ({ path, ...tagNote(c.root, path, change) })));
}

function existsOrNull(root: string, path: string): boolean {
  try {
    existingNote(root, path);
    return true;
  } catch {
    return false;
  }
}

export function tagListRoute(c: Ctx): TagListResponse {
  const db = openIndex(c.root);
  try {
    const rows = db.prepare("SELECT slug, MIN(word) AS word, COUNT(*) AS count FROM tags WHERE path NOT IN (SELECT value FROM json_each(?)) GROUP BY slug ORDER BY count DESC, slug").all(hiddenJson()) as unknown as TagCount[];
    return { tags: rows.map((r) => ({ slug: r.slug, word: r.word, count: Number(r.count) })) };
  } finally {
    db.close();
  }
}
