export const DESKTOP_WORDS = {
  t1: "T1 · Wide screen",
  sample: "Sample data",
  views: [
    { value: "full", label: "Full" },
    { value: "empty", label: "Empty" },
  ],
  toward: (goal: string) => `Toward ${goal}`,
  decideBy: (day: string) => `Decide by ${day}`,
  result: "Result",
  firstResult: "The first result opens here",
  inboxEmpty: "Nothing to sort",
  brainEmpty: {
    title: "No notes yet",
    body: "Your people, projects, topics and journal show here after you add them.",
  },
  findEmpty: {
    title: "No notes to search",
    body: "Add a note or a to-do, then search for it here.",
  },
  write: (title: string) => `Write about ${title}`,
};
