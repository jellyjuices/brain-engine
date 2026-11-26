import { loadAll } from "../core/files.ts";
import { lensPrivacy } from "../intake/lenses.ts";
import type { Job } from "../interface/api-types-jobs.ts";
import { type Answer, answersOf } from "./answers.ts";
import { countOf, groupItems, type ItemDraft, type Proposal } from "./group.ts";
import { keepQuoted, quoted } from "./guard.ts";
import { ask, HelperError } from "./runner.ts";
import { SUMMARY_SCHEMA, SUMMARY_SYSTEM, type SummaryItem, type SummaryReply, summaryUser } from "./summary-ask.ts";
import { subjectsFor } from "./subjects.ts";

const lensOf = (job: Job) => /^me\/([a-z]+)\.md$/.exec(job.note)?.[1];

function answerFor(root: string, job: Job): Answer {
  const lens = lensOf(job);
  if (!lens || !job.answer) throw new HelperError("gone");
  if (lensPrivacy(root, lens) === "skip") throw new HelperError("skipped");
  const answer = answersOf(root, lens).find((a) => a.id === job.answer);
  if (!answer) throw new HelperError("gone");
  return answer;
}

function drafts(kind: "todo" | "fact" | "note", items: readonly SummaryItem[]): (ItemDraft & { into: string })[] {
  return items.map(({ text, into, check, from, when, about }) => ({ kind, text, into, check, from, ...(kind === "todo" && when && { when }), ...(kind === "note" && about && { about }) }));
}

export async function runSummary(root: string, job: Job, signal: AbortSignal): Promise<Proposal> {
  const answer = answerFor(root, job);
  const source = answer.raw ?? answer.line;
  const notes = loadAll(root);
  const subjects = subjectsFor(notes, source);
  const user = summaryUser(answer.raw ? answer.question : undefined, source, subjects);
  const reply = (await ask({ kind: "intake_summary", system: SUMMARY_SYSTEM, user, schema: SUMMARY_SCHEMA, maxTokens: 1500, temperature: 0.3, signal })) as SummaryReply;
  const filed = [...drafts("todo", reply.todos), ...drafts("fact", reply.facts), ...drafts("note", reply.notes)];
  const { kept, no_quote, off_list } = keepQuoted(source, filed, new Set(subjects.map((s) => s.path)));
  const ideas = reply.goal_ideas.filter((g) => quoted(source, g.from));
  const items = groupItems(notes, [...kept, ...ideas.map((g): ItemDraft => ({ kind: "goal_idea", text: g.text, check: false, from: g.from }))]);
  const counts = { todos: countOf(items, "todo"), facts: countOf(items, "fact"), notes: countOf(items, "note"), goal_ideas: countOf(items, "goal_idea"), check: items.filter((i) => i.check).length, no_quote: no_quote + reply.goal_ideas.length - ideas.length, off_list };
  return { items, counts, ...(reply.care && { care: true }) };
}
