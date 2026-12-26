import { randomUUID } from "node:crypto";
import { answerFailure, answerQuestion, type AskedLine, MAX_QUESTION } from "../../helper/answer.ts";
import { MAX_LINES } from "../../helper/ask-lines.ts";
import { helperConfig } from "../../helper/config.ts";
import { REASONS, whyOff } from "../../helper/runner.ts";
import { HttpError } from "../server-auth.ts";
import { type Ctx, existingNote, safeNotePath, text } from "../server-context.ts";

export interface AnswerState {
  state: "working" | "done" | "failed";
  answer?: string;
  cites?: string[];
  error?: string;
}

interface Slot extends AnswerState {
  id: string;
}

const SLOTS = new Map<string, Slot>();

export function needHelper(): void {
  if (!helperConfig()) throw new HttpError(503, REASONS[whyOff()]);
}

function askedLine(c: Ctx, raw: unknown): AskedLine {
  const { path, line } = (raw ?? {}) as Record<string, unknown>;
  if (typeof path !== "string" || !Number.isInteger(line) || (line as number) < 1) throw new HttpError(400, 'Each line needs a "path" and a "line" number.');
  const safe = safeNotePath(path, false);
  existingNote(c.root, safe);
  return { path: safe, line: line as number };
}

function askedLines(c: Ctx): AskedLine[] {
  const raw = c.body.lines;
  if (!Array.isArray(raw) || !raw.length || raw.length > MAX_LINES) throw new HttpError(400, `"lines" must be a list of 1 to ${MAX_LINES} lines.`);
  return raw.map((l) => askedLine(c, l));
}

function settle(root: string, id: string, out: AnswerState): void {
  if (SLOTS.get(root)?.id === id) SLOTS.set(root, { id, ...out });
}

export function beginAnswer(root: string, question: string, lines: AskedLine[]): { id: string } {
  if (SLOTS.get(root)?.state === "working") throw new HttpError(409, "The helper is still answering a question. Try again soon.");
  const id = randomUUID();
  SLOTS.set(root, { id, state: "working" });
  void answerQuestion(root, question, lines).then(
    (a) => settle(root, id, { state: "done", ...a }),
    (e: unknown) => settle(root, id, { state: "failed", error: answerFailure(e) }),
  );
  return { id };
}

export function startAnswer(c: Ctx): { id: string } {
  needHelper();
  const question = text(c.body.question, "question")!.trim();
  if (question.length > MAX_QUESTION) throw new HttpError(400, `"question" must be at most ${MAX_QUESTION} characters.`);
  const lines = askedLines(c);
  return beginAnswer(c.root, question, lines);
}

export function readAnswer(c: Ctx): AnswerState {
  needHelper();
  const id = c.url.searchParams.get("id") ?? "";
  const slot = SLOTS.get(c.root);
  if (!id || slot?.id !== id) throw new HttpError(404, "No answer with that id.");
  const { id: _id, ...state } = slot;
  return state;
}
