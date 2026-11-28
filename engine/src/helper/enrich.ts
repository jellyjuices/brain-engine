import { loadAll, readNote } from "../core/files.ts";
import { titleOf } from "../core/notes.ts";
import type { Job } from "../interface/api-types-jobs.ts";
import { ENRICH_SCHEMA, ENRICH_SYSTEM, type EnrichReply, enrichUser } from "./enrich-ask.ts";
import { groupItems, type Proposal } from "./group.ts";
import { flat, keepQuoted } from "./guard.ts";
import { oneLine } from "./mark.ts";
import { ask } from "./runner.ts";
import { isPrivate, namedSubjects } from "./subjects.ts";

const MAX_NOTES = 10;

export async function runEnrich(root: string, job: Job, signal: AbortSignal): Promise<Proposal> {
  if (isPrivate(job.note)) throw new Error("Enrich does not read private notes.");
  const notes = loadAll(root);
  const file = readNote(root, job.note);
  const named = namedSubjects(notes, file.body, file.path, MAX_NOTES);
  const byPath = new Map(notes.map((n) => [n.path, n]));
  const shown = named.map((s) => ({ path: s.path, title: titleOf(byPath.get(s.path)!), body: byPath.get(s.path)!.body }));
  const reply = (await ask({ kind: "enrich", system: ENRICH_SYSTEM, user: enrichUser(file.body, shown), schema: ENRICH_SCHEMA, maxTokens: 3000, temperature: 0.2, signal })) as EnrichReply;
  const { kept, no_quote, off_list } = keepQuoted(file.body, reply.facts.filter((f) => oneLine(f.text)), new Set(named.map((s) => s.path)));
  const fresh = kept.filter((f) => !flat(byPath.get(f.into)!.body).includes(oneLine(f.text)));
  const items = groupItems(notes, fresh.map((f) => ({ kind: "fact", text: f.text, into: f.into, check: false, from: f.from })));
  return { items, counts: { facts: items.length, known: kept.length - fresh.length, no_quote, off_list } };
}
