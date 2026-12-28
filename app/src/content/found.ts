export type Section = "todo" | "question" | "note" | "goal";
export type Counts = readonly (readonly [Section, number])[];

const WORDS: Record<Section, [string, string]> = {
  todo: ["to-do", "to-dos"],
  question: ["open question", "open questions"],
  note: ["note", "notes"],
  goal: ["goal idea", "goal ideas"],
};

const MAX_PLACES = 3;
const EACH_GOES = "Each goes to the subject shown.";

function joined(parts: string[]): string {
  if (parts.length < 2) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

function phrase(section: Section, n: number, first: boolean): string {
  const [one, many] = WORDS[section];
  if (n === 1) return first ? `a new ${one}` : `a ${one}`;
  return first ? `new ${many}` : many;
}

function summed(counts: Counts): string {
  return counts.map(([s, n]) => `${n} ${WORDS[s][n === 1 ? 0 : 1]}`).join(", ");
}

export const found = {
  reading: "Searching for to-dos and notes…",
  failed: "Could not read. Tap to try again.",
  waits: "Waits for a helper",
  ready: "Ready to sort",
  notRunning: "The helper is not running on your home server.",
  busy: "The helper is busy on your home server.",
  stop: "Stop",
  stopped: "Stopped",
  older: (n: number) => `Search ${n} older ${n === 1 ? "answer" : "answers"} for to-dos and notes`,
  summary: summed,
  forResource: (counts: Counts) => `Found ${summed(counts)} for this resource`,
  title: (counts: Counts) =>
    counts.length
      ? `Add ${joined(counts.map(([s, n], i) => phrase(s, n, i === 0)))}?`
      : "Nothing to add",
  journalSource: (title: string, day: string) =>
    `Found in your journal entry “${title}”, ${day}. ${EACH_GOES}`,
  resourceSource: (title: string, day: string) =>
    `Found in your resource “${title}”, ${day}. ${EACH_GOES}`,
  answerSource: (question: string, day: string) =>
    `Found in your answer to “${question}”, ${day}. ${EACH_GOES}`,
  sections: {
    todo: "To-dos",
    question: "Open questions",
    note: "Notes",
    goal: "Goal ideas",
  } satisfies Record<Section, string>,
  noteKind: "note",
  questionKind: "open question",
  goals: "Goals",
  goal: "Goal",
  noGoal: "No goal",
  pickGoal: "Pick a goal",
  searchGoals: "Search goals",
  newSubject: (name: string) => `${name} (new)`,
  unsure: "Not sure where",
  repeat: (text: string) => `Looks like “${text}”`,
  readAgain: "Read again",
  keep: (text: string) => `Keep “${text}”`,
  button: (count: number, place: string | undefined) => {
    if (count === 0) return "Done";
    return place ? `Add ${count} to ${place}` : `Add ${count} to your notes`;
  },
  addedTo: (places: string[]) => {
    const shown =
      places.length > MAX_PLACES
        ? [...places.slice(0, MAX_PLACES - 1), `${places.length - MAX_PLACES + 1} more`]
        : places;
    return `Added to ${joined(shown)}`;
  },
  nothingAdded: "Nothing added",
  gone: "This was sorted already.",
  what: "what the helper found",
};
