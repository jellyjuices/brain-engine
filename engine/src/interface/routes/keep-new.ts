import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Draft } from "../../capture/actions.ts";
import type { Moves } from "../../helper/keep.ts";
import { fold } from "../../../shared/search/fold.ts";
import { subjectFor } from "./sort-new.ts";

export interface Fresh {
  moves: Moves;
  drafts: Draft[];
}

function freeRel(root: string, taken: ReadonlyMap<string, Draft>, rel: string): string {
  const base = rel.slice(0, -".md".length);
  let next = rel;
  for (let n = 2; taken.has(next) || existsSync(join(root, next)); n++) next = `${base}-${n}.md`;
  return next;
}

const nameKey = (d: Draft) => `${d.meta.type}\n${fold(String(d.meta.title))}`;

export function newSubjects(root: string, pairs: readonly [string, unknown][]): Fresh {
  const drafts = new Map<string, Draft>();
  const named = new Map<string, string>();
  const moves = pairs.map(([id, raw]): [string, string] => {
    const made = subjectFor(root, raw, `new.${id}`);
    if (!made.draft) return [id, made.into];
    const had = named.get(nameKey(made.draft));
    if (had) return [id, had];
    const draft = { ...made.draft, rel: freeRel(root, drafts, made.draft.rel) };
    drafts.set(draft.rel, draft);
    named.set(nameKey(draft), draft.rel);
    return [id, draft.rel];
  });
  return { moves: Object.fromEntries(moves), drafts: [...drafts.values()] };
}
