import { loadAll, readNote } from "../core/files.ts";
import type { Job } from "../interface/api-types-jobs.ts";
import { countOf, groupItems, type Proposal } from "./group.ts";
import { keepQuoted } from "./guard.ts";
import { oneLine } from "./mark.ts";
import { placeOf } from "./new-subject.ts";
import { reuseSubjects } from "./reuse.ts";
import { ask } from "./runner.ts";
import { SPLIT_SCHEMA, SPLIT_SYSTEM, type SplitReply, splitUser } from "./split-ask.ts";
import { isPrivate, subjectsFor } from "./subjects.ts";

export async function runSplit(root: string, job: Job, signal: AbortSignal): Promise<Proposal> {
  if (isPrivate(job.note)) throw new Error("Split does not read private notes.");
  const notes = loadAll(root);
  const file = readNote(root, job.note);
  const subjects = subjectsFor(notes, file.body, file.path);
  const reply = (await ask({ kind: "split", system: SPLIT_SYSTEM, user: splitUser(file.body, subjects), schema: SPLIT_SCHEMA, maxTokens: 4000, temperature: 0.2, signal })) as SplitReply;
  const filed = await reuseSubjects(root, notes, reply.items.filter((i) => oneLine(i.text)));
  const { kept, no_quote, off_list } = keepQuoted(file.body, filed.items, new Set([...subjects.map((s) => s.path), ...filed.paths]));
  const items = groupItems(notes, kept.map(({ kind, text, when, into, check, from, new_name, new_type }) => ({ kind, text, ...placeOf({ into, new_name, new_type }), check, from, ...(when && { when }) })));
  const counts = { todos: countOf(items, "todo"), facts: countOf(items, "fact"), check: items.filter((i) => i.check).length, new: items.filter((i) => i.new).length, no_quote, off_list };
  return { items, counts, ...(reply.care && { care: true }) };
}
