import { loadAll, readNote } from "../core/files.ts";
import type { Job } from "../interface/api-types-jobs.ts";
import { countOf, groupItems, type Proposal } from "./group.ts";
import { keepQuoted } from "./guard.ts";
import { oneLine } from "./mark.ts";
import { placeOf } from "./new-subject.ts";
import { reuseSubjects } from "./reuse.ts";
import { ask } from "./runner.ts";
import { goalsFor } from "./goal-lookup.ts";
import { SPLIT_SCHEMA, SPLIT_SYSTEM, type SplitItem, type SplitReply, splitUser } from "./split-ask.ts";
import { isPrivate, subjectsFor } from "./subjects.ts";

export async function runSplit(root: string, job: Job, signal: AbortSignal): Promise<Proposal> {
  if (isPrivate(job.note)) throw new Error("Split does not read private notes.");
  const notes = loadAll(root);
  const file = readNote(root, job.note);
  const subjects = subjectsFor(notes, file.body, file.path);
  const goals = await goalsFor(root, notes, file.body);
  const goalPaths = new Set(goals.map((g) => g.path));
  const reply = (await ask({ kind: "split", system: SPLIT_SYSTEM, user: splitUser(file.body, subjects, goals), schema: SPLIT_SCHEMA, maxTokens: 4000, temperature: 0.2, signal })) as SplitReply;
  const filed = await reuseSubjects(root, notes, reply.items.filter((i) => oneLine(i.text)));
  const { kept, no_quote, off_list } = keepQuoted(file.body, filed.items, new Set([...subjects.map((s) => s.path), ...filed.paths]));
  const toward = (i: SplitItem) => (i.kind === "todo" && i.toward && goalPaths.has(i.toward) ? { toward: i.toward } : {});
  const items = groupItems(notes, kept.map((i) => ({ kind: i.kind, text: i.text, ...placeOf(i), check: i.check, from: i.from, ...(i.when && { when: i.when }), ...toward(i) })));
  const towardCount = items.filter((i) => i.toward).length;
  const counts = { todos: countOf(items, "todo"), facts: countOf(items, "fact"), check: items.filter((i) => i.check).length, new: items.filter((i) => i.new).length, no_quote, off_list, ...(towardCount && { toward: towardCount }) };
  return { items, counts, ...(reply.care && { care: true }) };
}
