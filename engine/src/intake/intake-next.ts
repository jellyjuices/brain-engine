import type { Meta } from "../core/notes.ts";
import { rawTalks } from "./intake-resume.ts";
import { lensPrivacy, type Privacy, readSettings, stagesDone, type Track, trackOf } from "./lenses.ts";
import { stageLines, startQuestion } from "./stage-files.ts";
import { type Stage, stageLabel, STAGES } from "./stages.ts";
import { listThreads, plain, type ThreadSummary } from "./threads.ts";

interface IntakeQuestion {
  question: string;
  lens?: string;
  privacy?: Privacy;
  stage?: string;
}

interface IntakePhase {
  key: string;
  name: string;
  questions: IntakeQuestion[];
}

interface IntakeNext {
  threads: IntakeQuestion[];
  track?: Track;
  tracks?: Record<Track, IntakePhase[]>;
}

interface PhaseSource {
  root: string;
  files: Record<Track, string[]>;
  done: Record<string, string>;
  asked: Set<string>;
  saved: IntakeQuestion[];
}

const THREADS_LIMIT = 10;
const LAST_PHASE: Record<Track, number> = { self: 7, work: 10 };
const LAST_PHASE_AFTER_BOTH = 11;

export function nextQuestions(root: string): IntakeNext {
  const all = listThreads(root);
  const open = all.filter((t) => t.status === "open");
  return { threads: savedQuestions(root, open.slice(0, THREADS_LIMIT)), ...bothTracks(root, all, open) };
}

function savedQuestions(root: string, threads: ThreadSummary[]): IntakeQuestion[] {
  return threads
    .map((t) => ({ question: t.question, lens: t.lens, privacy: lensPrivacy(root, t.lens) }))
    .filter((q) => q.privacy !== "skip");
}

function bothTracks(root: string, all: ThreadSummary[], open: ThreadSummary[]): Omit<IntakeNext, "threads"> {
  const self = stageLines(root, "self");
  const work = stageLines(root, "work");
  const settings = readableSettings(root);
  if (!self || !work || !settings) return {};
  const source: PhaseSource = {
    root,
    files: { self, work },
    done: stagesDone(settings),
    asked: new Set([...all.map((t) => plain(t.question)), ...rawTalks(root).flatMap(questionsInTalk)]),
    saved: savedQuestions(root, open),
  };
  const tracks = { self: phasesOf(source, "self"), work: phasesOf(source, "work") };
  const isWaiting = [...tracks.self, ...tracks.work].some((phase) => phase.questions.length > 0);
  if (!isWaiting) tracks.self = phasesOf(source, "self", LAST_PHASE_AFTER_BOTH);
  return { track: trackOf(settings), tracks };
}

function readableSettings(root: string): Meta | undefined {
  try {
    return readSettings(root);
  } catch {
    return undefined;
  }
}

function questionsInTalk(talk: string): string[] {
  return [...plain(talk).matchAll(/\*\*q:\*\* (.+?)(?= \*\*a:\*\*| ## |$)/g)].map((match) => match[1]);
}

function phasesOf(source: PhaseSource, track: Track, last = LAST_PHASE[track]): IntakePhase[] {
  const stages = STAGES.filter((s) => s.track === track && s.n <= last);
  return stages.map((stage) => {
    const saved = source.saved.filter((q) => stages.find((s) => s.lenses[0] === q.lens) === stage);
    return { key: stage.key, name: stage.name, questions: [...firstQuestion(source, track, stage), ...saved] };
  });
}

function firstQuestion(source: PhaseSource, track: Track, stage: Stage): IntakeQuestion[] {
  if (source.done[stage.key]) return [];
  const question = startQuestion(source.files[track], stageLabel(stage));
  if (!question || source.asked.has(plain(question))) return [];
  const lens = stage.lenses[0];
  if (!lens) return [{ question, stage: stage.key }];
  const privacy = lensPrivacy(source.root, lens);
  return privacy === "skip" ? [] : [{ question, lens, privacy, stage: stage.key }];
}
