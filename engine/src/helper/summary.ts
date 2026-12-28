import { loadAll } from "../core/files.ts";
import { holdsPrivateWord } from "../core/locked.ts";
import { lensPrivacy } from "../intake/lenses.ts";
import type { Job } from "../interface/api-types-jobs.ts";
import { type Answer, answersOf } from "./answers.ts";
import { countOf, groupItems, type ItemDraft, type Proposal } from "./group.ts";
import { keepQuoted, quoted } from "./guard.ts";
import { placeOf } from "./new-subject.ts";
import { reuseSubjects } from "./reuse.ts";
import { ask, HelperError } from "./runner.ts";
import { SUMMARY_SCHEMA, SUMMARY_SYSTEM, type SummaryItem, type SummaryReply, summaryUser } from "./summary-ask.ts";
import { goalsFor } from "./goal-lookup.ts";
import { subjectsFor } from "./subjects.ts";

const lensOf = (job: Job) => /^me\/([a-z]+)\.md$/.exec(job.note)?.[1];

function answerFor(root: string, job: Job): Answer {
  const lens = lensOf(job);
  if (!lens || !job.answer) throw new HelperError("gone");
  if (lensPrivacy(root, lens) === "skip") throw new HelperError("skipped");
  const answer = answersOf(root, lens).find((a) => a.id === job.answer);
  if (!answer) throw new HelperError("gone");
  return holdsPrivateWord(`${answer.question ?? ""}\n${answer.raw ?? ""}`) ? { id: answer.id, lens: answer.lens, line: answer.line } : answer;
}

type Filed = ItemDraft & { into: string; new_name?: string; new_type?: string };

function drafts(kind: "fact" | "note" | "question", items: readonly SummaryItem[] = []): Filed[] {
  return items.map(({ text, into, check, from, about, new_name, new_type }) => ({ kind, text, into, new_name, new_type, check, from, ...(kind === "note" && about && { about }) }));
}

function todoDrafts(items: readonly SummaryItem[], goals: ReadonlySet<string>): Filed[] {
  return items.map(({ text, into, check, from, when, toward, new_name, new_type }) => ({ kind: "todo", text, into, new_name, new_type, check, from, ...(when && { when }), ...(toward && goals.has(toward) && { toward }) }));
}

const asDraft = ({ new_name, new_type, into, ...rest }: Filed): ItemDraft => ({ ...rest, ...placeOf({ into, new_name, new_type }) });

export async function runSummary(root: string, job: Job, signal: AbortSignal): Promise<Proposal> {
  const answer = answerFor(root, job);
  const source = answer.raw ?? answer.line;
  const notes = loadAll(root);
  const subjects = subjectsFor(notes, source);
  const goals = await goalsFor(root, notes, source);
  const user = summaryUser(answer.raw ? answer.question : undefined, source, subjects, goals);
  const reply = (await ask({ kind: "intake_summary", system: SUMMARY_SYSTEM, user, schema: SUMMARY_SCHEMA, maxTokens: 2000, temperature: 0.3, signal })) as SummaryReply;
  const proposed = [...todoDrafts(reply.todos, new Set(goals.map((g) => g.path))), ...drafts("fact", reply.facts), ...drafts("note", reply.notes), ...drafts("question", reply.questions)];
  const filed = await reuseSubjects(root, notes, proposed);
  const { kept, no_quote, off_list } = keepQuoted(source, filed.items, new Set([...subjects.map((s) => s.path), ...filed.paths]));
  const ideas = reply.goal_ideas.filter((g) => quoted(source, g.from));
  const items = groupItems(notes, [...kept.map(asDraft), ...ideas.map((g): ItemDraft => ({ kind: "goal_idea", text: g.text, check: false, from: g.from }))]);
  const counts = { todos: countOf(items, "todo"), facts: countOf(items, "fact"), notes: countOf(items, "note"), questions: countOf(items, "question"), toward: items.filter((i) => i.toward).length, new: items.filter((i) => i.new).length, goal_ideas: countOf(items, "goal_idea"), check: items.filter((i) => i.check).length, no_quote: no_quote + reply.goal_ideas.length - ideas.length, off_list };
  return { items, counts, ...(reply.care && { care: true }) };
}
