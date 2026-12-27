export type StageTrack = "self" | "work" | "both";

export interface Stage {
  n: number;
  key: string;
  name: string;
  lenses: string[];
  track: StageTrack;
}

export const STAGES: Stage[] = [
  { n: 0, key: "setup", name: "Set up", lenses: [], track: "both" },
  { n: 1, key: "dump", name: "Brain dump", lenses: [], track: "self" },
  { n: 2, key: "now", name: "Now", lenses: ["now"], track: "self" },
  { n: 3, key: "day", name: "A real day", lenses: ["day"], track: "self" },
  { n: 4, key: "people", name: "People", lenses: ["people"], track: "self" },
  { n: 5, key: "context", name: "Context", lenses: ["now"], track: "self" },
  { n: 6, key: "values", name: "Values", lenses: ["values"], track: "self" },
  { n: 7, key: "body-and-mind", name: "Body and mind", lenses: ["wellbeing"], track: "self" },
  { n: 8, key: "story", name: "Story", lenses: ["story"], track: "self" },
  { n: 9, key: "identity", name: "Identity", lenses: ["identity"], track: "self" },
  { n: 10, key: "future", name: "Future", lenses: ["future"], track: "self" },
  { n: 11, key: "mindset", name: "Mindset", lenses: ["mindset"], track: "self" },
  { n: 12, key: "synthesis", name: "Synthesis", lenses: ["profile"], track: "self" },
  { n: 1, key: "work-dump", name: "Work dump", lenses: [], track: "work" },
  { n: 2, key: "work-map", name: "Work map", lenses: [], track: "work" },
  { n: 3, key: "work-day", name: "Work day", lenses: ["day"], track: "work" },
  { n: 4, key: "work-people", name: "Work people", lenses: ["people"], track: "work" },
  { n: 5, key: "work-flow", name: "Flow moments", lenses: ["values"], track: "work" },
  { n: 6, key: "work-values", name: "Work values", lenses: ["values"], track: "work" },
  { n: 7, key: "work-story", name: "Career story", lenses: ["story"], track: "work" },
  { n: 8, key: "work-fear", name: "Fear and desire", lenses: ["future"], track: "work" },
  { n: 9, key: "work-mindset", name: "Work mindset", lenses: ["mindset"], track: "work" },
  { n: 10, key: "work-future", name: "Work future", lenses: ["future"], track: "work" },
  { n: 11, key: "work-scoped", name: "Work scoped", lenses: [], track: "work" },
];

export const SELF_STAGES = STAGES.filter((s) => s.track !== "work");
const WORK_STAGES = STAGES.filter((s) => s.track === "work");

export const stageLabel = (s: { n: number; key: string }) => (s.key.startsWith("work-") ? `W${s.n}` : String(s.n));

export function findStage(q: string): Stage | undefined {
  const needle = q.toLowerCase().trim();
  const work = needle.match(/^w(\d+)$/);
  if (work) return WORK_STAGES.find((s) => String(s.n) === work[1]);
  const byKey = STAGES.find((s) => s.key === needle);
  if (byKey) return byKey;
  return SELF_STAGES.find((s) => String(s.n) === needle || s.name.toLowerCase() === needle || s.lenses.includes(needle));
}

export function needStage(q: string): Stage {
  const stage = findStage(q);
  if (!stage) throw new Error(`unknown stage ${q}. Use a number 0 to ${SELF_STAGES.at(-1)?.n}, ${stageLabel(WORK_STAGES[0])} to ${stageLabel(WORK_STAGES[WORK_STAGES.length - 1])}, a stage name or a lens.`);
  return stage;
}
