import { posix } from "node:path";
import { SLUG, str, type Note } from "../../src/core/notes.ts";

export const OLD_GOAL_STATE = "later";

export function parentSlug(n: Note): string | undefined {
  const raw = str(n.meta.parent);
  if (!raw) return undefined;
  const target = raw.match(/\]\(([^)\s]+)\)/)?.[1] ?? raw;
  const slug = posix.basename(target, ".md");
  return SLUG.test(slug) ? slug : undefined;
}
