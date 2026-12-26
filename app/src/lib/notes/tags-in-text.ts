import { bodyWithTag, isTagWord, noteTags, tagSlug } from "@shared/tags/index.ts";
import type { StoredNote } from "./model.ts";

const ENGINE_TAG = "intake";

type TaggedNote = Pick<StoredNote, "path" | "type" | "body" | "tags">;

function withLastLine(body: string, tags: string[]): string {
  const at = body.trimEnd().lastIndexOf("\n") + 1;
  const lastLine = tags.reduce((line, tag) => bodyWithTag(line, tag), body.slice(at));
  return body.trim() ? body.slice(0, at) + lastLine : lastLine.trim();
}

export function tagsInText({ path, type, body, tags }: TaggedNote) {
  const hasEngineTag = path.startsWith("me/") || type === "Capture";

  function isForEngine(tag: string) {
    return hasEngineTag && tagSlug(tag) === ENGINE_TAG;
  }

  function notIn(text: string) {
    const written = new Set(noteTags(text).map((tag) => tag.slug));
    return tags.filter((tag) => isForEngine(tag) || !written.has(tagSlug(tag)));
  }

  const left = notIn(body);
  const missing = left.filter((tag) => !isForEngine(tag) && isTagWord(tag));
  if (missing.length === 0) return { text: body, tags: left };
  const text = withLastLine(body, missing);
  const kept = notIn(text);
  return missing.some((tag) => kept.includes(tag))
    ? { text: body, tags: left }
    : { text, tags: kept };
}
