export const NOW = "2026-12-10";
export const SUBJECT = "Garden shed";
const GOAL = "Build a cabin";
export const ASKED = "What takes up room in your head right now?";

export const WORDS = {
  sortTitle: "Sort",
  addAll: "Add 2 to-dos, 2 open questions and 1 note?",
  hint: `Found in your answer to “${ASKED}”, Dec 10. Each goes to its subject.`,
  todos: "To-dos",
  questions: "Open questions",
  notes: "Notes",
  open: "open question",
  note: "note",
  keep: (text: string) => `Keep “${text}”`,
  addButton: (n: number) => `Add ${n} to ${SUBJECT}`,
  answerIntake: "Answer in intake",
  markDone: "Done, no answer needed",
  delete: "Delete",
  doneToast: "Marked done",
  fromSubject: (subject: string) => `Open question · ${subject}`,
  intake: "Intake",
  next: "Next",
  later: "Later",
  placeholder: "Type your answer",
  closedNote: (q: string) => `Answered: ${q}`,
  scenario: "Scenario",
};

export interface FoundTodo {
  id: string;
  text: string;
  goal?: string;
  when?: string;
}

export interface OpenQuestion {
  id: string;
  text: string;
  date: string;
  dateLabel: string;
  subject: string;
}

export const FOUND_TODOS: FoundTodo[] = [
  { id: "t1", text: "Buy cedar boards", goal: GOAL, when: "Fri, Dec 11" },
  { id: "t2", text: "Ask Alex for the permit forms" },
];

export const FOUND_QUESTIONS: OpenQuestion[] = [
  {
    id: "q1",
    text: "Should the shed hold a workbench?",
    date: NOW,
    dateLabel: "Dec 10",
    subject: SUBJECT,
  },
  {
    id: "q2",
    text: "Do I need a permit for a shed this size?",
    date: NOW,
    dateLabel: "Dec 10",
    subject: SUBJECT,
  },
];

export const FOUND_NOTE = { id: "n1", text: "I feel calm when I work on the shed" };

export const SUBJECT_QUESTIONS: OpenQuestion[] = [
  ...FOUND_QUESTIONS,
  {
    id: "q3",
    text: "Cedar or pine for the floor?",
    date: "2026-11-28",
    dateLabel: "Nov 28",
    subject: SUBJECT,
  },
];

export const NEXT_ASKED = "What does a busy week look like?";
