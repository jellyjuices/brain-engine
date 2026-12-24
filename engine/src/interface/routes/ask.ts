import { find, findHits, type Filters, routeEmbedder, shortAnswer } from "../../core/search.ts";
import { buildCard, matchSubject } from "../../reports/card.ts";
import { loadAll } from "../../core/files.ts";
import { readQuestion } from "../../../shared/ask/question.ts";
import type { DigestLine } from "../../../shared/ask/digest.ts";
import { askLines } from "../../helper/ask-lines.ts";
import { HttpError } from "../server-auth.ts";
import type { Ctx } from "../server-context.ts";
import type { AnswerCard, FindHit, Meaning } from "../../core/search.ts";
import type { Card } from "../../reports/card.ts";

export interface AskResponse {
  question: string;
  card?: Card;
  lines: DigestLine[];
  answer: AnswerCard | null;
  meaning: Meaning;
  hits: FindHit[];
  model: null;
}

export async function askRoute(c: Ctx): Promise<AskResponse> {
  const params = c.url.searchParams;
  const q = params.get("q") ?? "";
  if (!q.trim()) throw new HttpError(400, `Missing "q".`);
  const terms = readQuestion(q).terms;
  const result = await find(c.root, terms, {}, await routeEmbedder(c.root));
  const found = {
    answer: shortAnswer(result.answer),
    meaning: result.meaning,
    hits: findHits(result),
  };
  const notes = loadAll(c.root);
  const subject = matchSubject(notes, terms);
  const card = subject ? buildCard(c.root, notes, subject) : undefined;
  const lines = askLines(c.root, notes, q, found.hits);
  return { question: q, card, lines, ...found, model: null };
}
