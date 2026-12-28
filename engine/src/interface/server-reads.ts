import { engineVersion } from "../core/engine.ts";
import { buildCard, cardScope, fullHistory, matchSubject } from "../reports/card.ts";
import { buildChanges } from "../../shared/ask/changes.ts";
import { lockedCheck } from "../core/locked.ts";
import { type Note, SLUG, summary } from "../core/notes.ts";
import { loadAll, notePaths } from "../core/files.ts";
import { areaBrief, areaMarkdown, todayMarkdown, todayReport, weeklyMarkdown, weeklyReport } from "../reports/reports.ts";
import { changedVectors, feedModel, list, search } from "../core/search.ts";
import type { NotesSinceResponse } from "./api-types.ts";
import { dayList, rowRef } from "../todos/day-list.ts";
import { nextQuestions } from "../intake/intake-next.ts";
import { intakeStatus } from "../intake/intake-status.ts";
import { lensPath, lensPrivacy, setTrack, type Stage } from "../intake/lenses.ts";
import { firstQuestionStage, saveDump, skipQuestion } from "../intake/first-question.ts";
import { saveLensAnswer, type SaveOptions } from "../intake/lens-answers.ts";
import { alreadyFiled, phoneMark } from "../capture/pull.ts";
import { HttpError } from "./server-auth.ts";
import { afterWrite, asUserError, type Ctx, existingNote, fullNoteJson, noteJson, readableNotePath, text } from "./server-context.ts";
import { jobForAnswer } from "../helper/queue.ts";
import { needsCare } from "../../shared/care/index.ts";
import { OWNER_BY, ownerWriters } from "../core/owner.ts";
import { voiceReady } from "../voice/transcribe.ts";

export function health(root: string) {
  return { ok: true, version: engineVersion(), note_count: notePaths(root).length, voice: voiceReady() };
}

export function notesSince(c: Ctx): NotesSinceResponse {
  const raw = c.url.searchParams.get("since");
  const since = raw ? Date.parse(raw) : 0;
  if (Number.isNaN(since)) throw new HttpError(400, `"since" must be an ISO date or time.`);
  const now = new Date().toISOString();
  const notes = loadAll(c.root).filter((n) => n.mtime >= since);
  const model = feedModel();
  const isLocked = lockedCheck();
  const withLock = (n: Note) => ({ ...noteJson(c.root, n), ...(isLocked(n) && { locked: true as const }) });
  return { now, notes: notes.map(withLock), model, vectors: changedVectors(c.root, since, model) };
}

export function oneNote(c: Ctx, rawPath: string) {
  const note = existingNote(c.root, readableNotePath(c, rawPath));
  return fullNoteJson(c.root, loadAll(c.root), note);
}

export function cardRoute(c: Ctx) {
  const query = c.url.searchParams.get("q") ?? "";
  if (!query.trim()) throw new HttpError(400, `Missing "q".`);
  const hits = search(c.root, query);
  const notes = loadAll(c.root);
  const subject = matchSubject(notes, query);
  const card = subject && buildCard(c.root, notes, subject);
  return card ? { card, hits } : hits;
}

export function changesRoute(c: Ctx) {
  const path = c.url.searchParams.get("path");
  if (!path) throw new HttpError(400, `Missing "path".`);
  const notes = loadAll(c.root);
  const n = notes.find((x) => x.path === path);
  if (!n) throw new HttpError(404, `No note at ${path}.`);
  return buildChanges(fullHistory(cardScope(c.root, notes, n)));
}

export function report(c: Ctx, rawName: string) {
  let name = rawName;
  try {
    name = decodeURIComponent(rawName);
  } catch {
    throw new HttpError(400, "That name is not valid.");
  }
  if (name === "today") {
    const r = todayReport(c.root);
    return { ...r, markdown: todayMarkdown(r) };
  }
  if (name === "weekly") {
    const r = weeklyReport(c.root);
    return { ...r, markdown: weeklyMarkdown(r) };
  }
  const area = /^area\/(.+)$/.exec(name)?.[1];
  if (!area || !SLUG.test(area)) throw new HttpError(404, `No report named ${name}.`);
  const brief = areaBrief(c.root, area);
  return { ...brief, note: brief.note && summary(brief.note), markdown: areaMarkdown(brief) };
}

const intakeWriters = () => [...ownerWriters(), "gemini-nano"];

export function intakeStatusRoute(c: Ctx) {
  return intakeStatus(c.root);
}

export function intakeNext(c: Ctx) {
  return nextQuestions(c.root);
}

export function intakeSave(c: Ctx) {
  const stage = stageOf(c, text(c.body.lens, "lens", false)?.trim());
  const answer = answerOf(c);
  const clientId = text(c.body.client_id, "client_id", false);
  const isRepeat = clientId !== undefined && alreadyFiled(c.root, clientId);
  const saved = stage?.lenses.length === 0 ? saveToInbox(c, stage, answer, clientId, isRepeat) : saveToLens(c, stage, answer, clientId, isRepeat);
  return { ...saved, ...(needsCare(answer.line, answer.raw) && { care: true }) };
}

interface IntakeAnswer {
  question: string;
  line: string;
  by: string;
  raw?: string;
}

function answerOf(c: Ctx): IntakeAnswer {
  const question = text(c.body.question, "question")!.trim();
  const line = text(c.body.line, "line")!.trim();
  if (!line) throw new HttpError(400, `Missing "line".`);
  const by = text(c.body.by, "by", false) ?? OWNER_BY;
  if (!intakeWriters().includes(by)) throw new HttpError(400, `"by" must be one of: ${intakeWriters().join(", ")}.`);
  return { question, line, by, raw: text(c.body.raw, "raw", false)?.trim() };
}

function stageOf(c: Ctx, lens?: string): Stage | undefined {
  const stage = text(c.body.stage, "stage", false);
  return stage === undefined ? undefined : asUserError(() => firstQuestionStage(stage, lens));
}

function saveToInbox(c: Ctx, stage: Stage, { line, raw }: IntakeAnswer, clientId: string | undefined, isRepeat: boolean) {
  if (isRepeat) return { paths: [], created: false };
  const paths = asUserError(() => afterWrite(c.root, () => saveDump(c.root, stage, raw || line, clientId && phoneMark(clientId))));
  return { paths };
}

function saveToLens(c: Ctx, stage: Stage | undefined, { question, line, by, raw }: IntakeAnswer, clientId: string | undefined, isRepeat: boolean) {
  const lens = text(c.body.lens, "lens")!.trim();
  const privacy = asUserError(() => lensPrivacy(c.root, lens));
  if (isRepeat) return { path: lensPath(lens), created: false };
  const options: SaveOptions = {
    question,
    raw: privacy === "full" ? raw : undefined,
    by,
    keepQuestion: stage !== undefined,
    frame: stage?.track === "work" ? "work" : undefined,
    logMark: clientId && phoneMark(clientId),
  };
  const note = asUserError(() => afterWrite(c.root, () => saveLensAnswer(c.root, lens, line, options)));
  const job = c.caller === "agent" ? undefined : jobForAnswer(c.root, lens, needsCare(line, raw));
  return { path: note.path, ...(job && { job }) };
}

export function intakeSkip(c: Ctx) {
  const question = text(c.body.question, "question")!.trim();
  const stage = stageOf(c);
  asUserError(() => afterWrite(c.root, () => skipQuestion(c.root, question, stage)));
  return { ok: true };
}

export function intakeTrack(c: Ctx) {
  const track = text(c.body.track, "track")!.trim();
  return { track: asUserError(() => setTrack(c.root, track)) };
}

export function todayRoute(c: Ctx) {
  const items = dayList(c.root).map((x) => ({ ...x, ref: rowRef(x) }));
  return { date: new Date().toLocaleDateString("en-CA"), items };
}

export function listRoute(c: Ctx) {
  const params = c.url.searchParams;
  const limit = params.get("limit") ? Number(params.get("limit")) : undefined;
  return list(c.root, { type: params.get("type") ?? undefined, tag: params.get("tag") ?? undefined, area: params.get("area") ?? undefined, status: params.get("status") ?? undefined, limit });
}
