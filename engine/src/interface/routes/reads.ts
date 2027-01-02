import { referencesTo, type ReferencesResult } from "../../core/references.ts";
import { today } from "../../core/notes.ts";
import { TODO_VIEWS, todosInView, type TodoView } from "../../../shared/todos/index.ts";
import { loadAll } from "../../core/files.ts";
import { readLog, shownLog } from "../../core/log.ts";
import { type AgentHit, agentHits, type AnswerCard, find, findHits, type Filters, type FindResult, type Meaning, routeEmbedder, shortAnswer } from "../../core/search.ts";
import { buildCard, type Card, matchSubject } from "../../reports/card.ts";
import { rowRef } from "../../todos/day-list.ts";
import { decideByLoops } from "../../todos/decide-by.ts";
import { eventLoops } from "../../todos/event-loops.ts";
import { goalNotes } from "../../todos/goal-todos.ts";
import { allLoops } from "../../todos/todos.ts";
import type { FindResponse, LogResponse, TodosResponse } from "../api-types.ts";
import { HttpError } from "../server-auth.ts";
import type { Ctx } from "../server-context.ts";
import { readQuestion } from "../../../shared/ask/question.ts";
import { intakeAnswers } from "../../intake/look-back-answers.ts";

const MAX_LOG = 200;

export const answersRoute = (c: Ctx) => intakeAnswers(c.root);

const FILTERS = ["type", "tag", "area", "status"] as const;

const AGENT_LIMIT = 8;
const NO_HITS = "No note matches. The brain may not hold this. Try one or two other words, and never guess what a note says.";
const HITS_NOTE = "A hit is a note that matches, not an answer. by says why it matched: meaning is a loose match and can be off topic. Call read_note before you state what a note says.";

export interface AgentFindResponse {
  note: string;
  top_line: AnswerCard | null;
  meaning: Meaning;
  hits: AgentHit[];
  card?: Card;
}

function agentFound(result: FindResult): AgentFindResponse {
  const hits = agentHits(result);
  return { note: hits.length ? HITS_NOTE : NO_HITS, top_line: shortAnswer(result.answer), meaning: result.meaning, hits };
}

export async function findRoute(c: Ctx): Promise<FindResponse | AgentFindResponse> {
  const params = c.url.searchParams;
  const q = params.get("q") ?? "";
  if (!q.trim()) throw new HttpError(400, `Missing "q".`);
  const isAgent = c.caller === "agent";
  const filters: Filters = { limit: params.get("limit") ? Number(params.get("limit")) : isAgent ? AGENT_LIMIT : undefined };
  for (const key of FILTERS) filters[key] = params.get(key) ?? undefined;
  const terms = readQuestion(q).terms;
  const result = await find(c.root, terms, filters, await routeEmbedder(c.root));
  const found = isAgent
    ? agentFound(result)
    : {
        answer: shortAnswer(result.answer),
        meaning: result.meaning,
        hits: findHits(result),
      };
  if (FILTERS.some((key) => filters[key])) return found;
  const notes = loadAll(c.root);
  const subject = matchSubject(notes, terms);
  if (!subject) return found;
  const card = buildCard(c.root, notes, subject);
  return isAgent ? { ...found, card } : { card, ...found };
}

export function todosRoute(c: Ctx): TodosResponse {
  const view = (c.url.searchParams.get("view") ?? "today") as TodoView;
  if (!TODO_VIEWS.includes(view))
    throw new HttpError(400, `"view" must be one of: ${TODO_VIEWS.join(", ")}.`);
  const now = today();
  const notes = loadAll(c.root);
  const todos = [...allLoops(notes, { done: false }), ...decideByLoops(notes), ...eventLoops(notes)];
  const items = todosInView(view, todos, goalNotes(notes), now).map((l) => ({
    ...l,
    ref: rowRef(l),
  }));
  return { view, date: now, items };
}

export function logRoute(c: Ctx): LogResponse {
  const n = Math.min(Number(c.url.searchParams.get("n") ?? 20) || 20, MAX_LOG);
  const undone = new Set(readLog(c.root).flatMap((e) => (e.undoes ? [e.undoes] : [])));
  const entries = shownLog(c.root, n).map((e) => ({
    at: e.at,
    msg: e.msg,
    ...(e.id && { id: e.id }),
    undoable: !!(e.id && e.undo && !undone.has(e.id)),
  }));
  return { entries };
}

export function referencesRoute(c: Ctx): ReferencesResult {
  const path = c.url.searchParams.get("path");
  if (!path) throw new HttpError(400, 'Missing "path".');
  const notes = loadAll(c.root);
  return referencesTo(c.root, notes, path);
}
