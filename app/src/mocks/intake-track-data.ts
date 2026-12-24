export type MockTrack = "self" | "work";

export interface MockStage {
  key: string;
  name: string;
  state: "done" | "started" | "not started" | "skipped";
  doneAt?: string;
}

export interface MockStatus {
  track: MockTrack;
  stages: MockStage[];
  next?: MockStage;
  other: { track: MockTrack; done: number; total: number };
  tracksDone: MockTrack[];
}

const WORK_NAMES = [
  "Work dump",
  "Work map",
  "Work day",
  "Work people",
  "Flow moments",
  "Work values",
  "Career story",
  "Fear and desire",
  "Work mindset",
  "Work future",
  "Work scoped",
];

const SELF_NAMES = [
  "Brain dump",
  "Now",
  "A real day",
  "People",
  "Context",
  "Values",
  "Body and mind",
  "Story",
  "Identity",
  "Future",
  "Mindset",
  "Synthesis",
];

const NAMES: Record<MockTrack, string[]> = { work: WORK_NAMES, self: SELF_NAMES };

function status(
  track: MockTrack,
  done: number,
  otherDone: number,
  tracksDone: MockTrack[] = [],
): MockStatus {
  const other = track === "work" ? "self" : "work";
  const stages = NAMES[track].map((name, i): MockStage => {
    if (i < done)
      return {
        key: name,
        name,
        state: "done",
        doneAt: `2026-11-${String(i + 3).padStart(2, "0")}`,
      };
    return { key: name, name, state: i === done && done > 0 ? "started" : "not started" };
  });
  return {
    track,
    stages,
    next: stages.find((s) => s.state !== "done"),
    other: { track: other, done: otherDone, total: NAMES[other].length },
    tracksDone,
  };
}

export const STATUSES: Record<string, MockStatus> = {
  work: status("work", 2, 0),
  self: status("self", 3, 0),
  scoped: status("work", 11, 0, ["work"]),
  handed: status("self", 0, 11, ["work"]),
  empty: status("work", 2, 0),
  asked: status("work", 2, 0),
};

export const QUESTIONS: Record<MockTrack, string[]> = {
  work: [
    "Walk me through your last work day, from the first message.",
    "Which part of that day gave you energy?",
  ],
  self: [
    "If you wrote a short overview of your life right now, what would you put in it?",
    "Three words for who you are right now?",
  ],
};

export const TRACK_WORDS = {
  title: "J1 · The track and its stages on Intake",
  scenario: "Scenario",
  scenarios: [
    { value: "work", label: "Work" },
    { value: "self", label: "Life" },
    { value: "scoped", label: "Work covered" },
    { value: "handed", label: "After hand-off" },
    { value: "empty", label: "No questions" },
    { value: "asked", label: "Open question" },
  ],
  track: { work: "Your work", self: "You and your life" } satisfies Record<MockTrack, string>,
  nextStage: (name: string) => `Next: ${name}`,
  allDone: "All stages done",
  count: (done: number, total: number) => `${done} of ${total} stages done`,
  covered: (track: string) => `${track}: covered for now`,
  nextTrack: (track: string) => `Next: ${track.toLowerCase()}`,
  next: "Next stage",
  done: (date: string) => `Done ${date}`,
  state: { done: "Done", started: "Started", "not started": "Not yet", skipped: "Skipped" },
  otherTrack: "The other track",
  switch: "To change tracks, tell your intake helper.",
  stages: "Stages",
  askedAbout: "Studio move",
  askedQuestion: "Does the kiln fit through the new door?",
};
