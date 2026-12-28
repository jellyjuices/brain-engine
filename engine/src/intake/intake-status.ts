import { folderOf, type Note, str, typeOf } from "../core/notes.ts";
import { loadAll } from "../core/files.ts";
import { lensPath, lensPrivacy, readSettings, STAGES, stagesDone, THREAD_STATUS, trackOf, tracksDone, type ThreadStatus, type Track } from "./lenses.ts";
import { stageLabel } from "./stages.ts";
import { intakeBlocks } from "./lens-answers.ts";
import { type LastQuestion, lastQuestion } from "./intake-resume.ts";
import { listThreads } from "./threads.ts";
import { yearlyReady } from "./yearly.ts";

export type StageState = "done" | "started" | "not started" | "skipped";

export interface StageStatus {
  n: number;
  key: string;
  name: string;
  state: StageState;
  sessions: number;
  privacy?: string;
  doneAt?: string;
}

export interface IntakeStatus {
  stages: StageStatus[];
  next?: StageStatus;
  current?: { n: number; name: string };
  track: Track;
  other: { track: Track; done: number; total: number };
  tracksDone: string[];
  openThreads: number;
  lastQuestion?: LastQuestion;
  threads: Record<ThreadStatus, number>;
  openLoops: { captured: number; inInbox: number; sorted: number };
  yearlyLookBack: boolean;
}

export function intakeStatus(root: string, notes = loadAll(root)): IntakeStatus {
  const settings = readSettings(root);
  const done = stagesDone(settings);
  const track = trackOf(settings);
  const tracksDoneMap = tracksDone(settings);
  const byPath = new Map(notes.map((n) => [n.path, n]));
  const intake = notes.filter((n) => typeOf(n) === "Capture" && (Array.isArray(n.meta.tags) ? n.meta.tags.map(String) : []).includes("intake") && n.meta.outcome !== "drop");
  const otherTrack: Track = track === "work" ? "self" : "work";
  const otherStages = STAGES.filter((s) => s.track === otherTrack);
  const stages = STAGES.filter((s) => s.track === "both" || s.track === track).map((s): StageStatus => {
    const lensNotes = s.lenses.map((l) => byPath.get(lensPath(l))).filter((n): n is Note => !!n);
    const sessions = lensNotes.reduce((k, n) => k + intakeBlocks(n).length, 0);
    const privs = s.lenses.map((l) => lensPrivacy(root, l));
    const base = { n: s.n, key: s.key, name: s.name, sessions, privacy: privs.length ? [...new Set(privs)].join(", ") : undefined };
    if (done[s.key]) return { ...base, state: "done", doneAt: String(done[s.key]) };
    if (privs.length && privs.every((p) => p === "skip")) return { ...base, state: "skipped" };
    if (s.key === "setup") return { ...base, state: str(settings.called) ? "started" : "not started" };
    if (s.key === "dump") return { ...base, state: intake.length ? "started" : "not started", sessions: 0 };
    return { ...base, state: sessions ? "started" : "not started" };
  });
  const threads = Object.fromEntries(THREAD_STATUS.map((s) => [s, 0])) as Record<ThreadStatus, number>;
  for (const thread of listThreads(root)) {
    const s = thread.status as ThreadStatus;
    if (s in threads) threads[s]++;
  }
  const inInbox = intake.filter((n) => folderOf(n) === "inbox" && !n.meta.outcome).length;
  const next = stages.find((s) => s.state !== "done" && s.state !== "skipped");
  return {
    stages,
    next,
    current: next && { n: next.n, name: next.name },
    openThreads: threads.open,
    lastQuestion: lastQuestion(root),
    threads,
    openLoops: { captured: intake.length, inInbox, sorted: intake.length - inInbox },
    track,
    other: { track: otherTrack, done: otherStages.filter((s) => done[s.key]).length, total: otherStages.length },
    tracksDone: Object.keys(tracksDoneMap),
    yearlyLookBack: yearlyReady(root),
  };
}

export function intakeStatusMarkdown(s: IntakeStatus): string {
  const label = (x: StageStatus) =>
    x.state === "done" ? `done ${x.doneAt}` : x.state === "started" && x.sessions ? `started, ${x.sessions} session${x.sessions === 1 ? "" : "s"}` : x.state;
  const rows = s.stages.map((x) => `| ${stageLabel(x)} | ${x.name} | ${label(x)} | ${x.privacy ?? ""} |`);
  return [
    "# Intake status",
    "",
    `**Track:** ${s.track}`,
    `**Other track:** ${s.other.track}, ${s.other.done} of ${s.other.total} stages done`,
    "",
    "| Stage | Name | State | Privacy |",
    "| --- | --- | --- | --- |",
    ...rows,
    "",
    `**Next:** ${s.next ? `stage ${stageLabel(s.next)}, ${s.next.name}` : "all stages done or skipped"}`,
    "",
    `**Threads:** ${s.threads.open} open, ${s.threads.talked} talked, ${s.threads.parked} parked, ${s.threads.closed} closed.`,
    "",
    `**To-dos:** ${s.openLoops.captured} captured, ${s.openLoops.sorted} sorted, ${s.openLoops.inInbox} waiting in the inbox.`,
    ...(s.yearlyLookBack ? ["", "**Look back:** A yearly look back is ready."] : []),
  ].join("\n");
}
