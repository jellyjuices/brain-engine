type Track = "self" | "work";
type StageState = "done" | "started" | "skipped" | "not started";

export interface StageSample {
  key: string;
  name: string;
  state: StageState;
  doneAt?: string;
}

export interface TrackSample {
  track: Track;
  stages: StageSample[];
  other: { track: Track; done: number; total: number };
  tracksDone: Track[];
  questions: string[];
}

export type IntakeScenario =
  "work" | "self" | "handoff" | "both-done" | "no-questions" | "loading" | "error" | "offline";

export const INTAKE_SCENARIOS: { value: IntakeScenario; label: string }[] = [
  { value: "work", label: "Work track" },
  { value: "self", label: "Self track" },
  { value: "handoff", label: "Work done, self next" },
  { value: "both-done", label: "Both done" },
  { value: "no-questions", label: "Empty" },
  { value: "loading", label: "Loading" },
  { value: "error", label: "Error" },
  { value: "offline", label: "Offline" },
];

export const INTAKE_WORDS = {
  t1: "T1 · Option A · The question first, the track in one row",
  t1Pick:
    "My pick. Intake still opens on one question, and the stages are one tap away. Try: tap the track row, then answer a question.",
  t2: "T2 · Option B · The stages first, then the questions",
  t2Pick:
    "Not my pick. It shows the whole track at once, but a small screen needs one more tap to reach a question. Try: tap Answer.",
  tracks: { work: "Work track", self: "Self track" },
  next: "Next",
  nextStage: (name: string) => `Next: ${name}`,
  started: "Started",
  skipped: "Skipped",
  doneOn: (day: string) => `Done ${day}`,
  doneCount: (done: number, total: number) => `${done} of ${total} done`,
  trackDone: "Done",
  otherTrack: "Other track",
  stages: "Stages",
  where: "Your AI app asks the questions of each stage, in a chat.",
  answer: (count: number) => (count === 1 ? "Answer 1 question" : `Answer ${count} questions`),
};

const WORK = [
  ["work-dump", "Work dump"],
  ["work-map", "Work map"],
  ["work-day", "Work day"],
  ["work-people", "Work people"],
  ["work-flow", "Flow moments"],
  ["work-values", "Work values"],
  ["work-story", "Career story"],
  ["work-fear", "Fear and desire"],
  ["work-mindset", "Work mindset"],
  ["work-future", "Work future"],
  ["work-scoped", "Work scoped"],
] as const;

const SELF = [
  ["dump", "Brain dump"],
  ["now", "Now"],
  ["day", "A real day"],
  ["people", "People"],
  ["context", "Context"],
  ["values", "Values"],
  ["body-and-mind", "Body and mind"],
  ["story", "Story"],
  ["identity", "Identity"],
  ["future", "Future"],
  ["mindset", "Mindset"],
  ["synthesis", "Synthesis"],
] as const;

const DAYS = ["2026-11-30", "2026-12-03", "2026-12-08", "2026-12-14", "2026-12-20"];

function stagesOf(
  list: readonly (readonly [string, string])[],
  done: number,
  marks: Record<string, StageState> = {},
): StageSample[] {
  return list.map(([key, name], i) => {
    if (marks[key]) return { key, name, state: marks[key] };
    if (i >= done) return { key, name, state: "not started" };
    return { key, name, state: "done", doneAt: DAYS[Math.min(i, DAYS.length - 1)] };
  });
}

const QUESTIONS = [
  "Who taught you the most about how you work, by example or by warning?",
  "What did you want from work five years ago, and what do you want now?",
  "Which part of last week gave you the most energy?",
];

const ON_WORK: TrackSample = {
  track: "work",
  stages: stagesOf(WORK, 3, { "work-people": "started" }),
  other: { track: "self", done: 2, total: SELF.length },
  tracksDone: [],
  questions: QUESTIONS,
};

export const INTAKE_SAMPLES: Record<
  Exclude<IntakeScenario, "loading" | "error" | "offline">,
  TrackSample
> = {
  work: ON_WORK,
  self: {
    track: "self",
    stages: stagesOf(SELF, 5, { "body-and-mind": "skipped" }),
    other: { track: "work", done: 0, total: WORK.length },
    tracksDone: [],
    questions: QUESTIONS.slice(2),
  },
  handoff: {
    track: "self",
    stages: stagesOf(SELF, 0),
    other: { track: "work", done: WORK.length, total: WORK.length },
    tracksDone: ["work"],
    questions: QUESTIONS.slice(1),
  },
  "both-done": {
    track: "self",
    stages: stagesOf(SELF, SELF.length),
    other: { track: "work", done: WORK.length, total: WORK.length },
    tracksDone: ["work", "self"],
    questions: QUESTIONS.slice(0, 1),
  },
  "no-questions": { ...ON_WORK, questions: [] },
};

export function nextStage(sample: TrackSample): StageSample | undefined {
  return sample.stages.find((s) => s.state === "started" || s.state === "not started");
}

export function stagesDone(sample: TrackSample): number {
  return sample.stages.filter((s) => s.state === "done").length;
}
