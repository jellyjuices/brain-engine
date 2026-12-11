export const HISTORY_WORDS = {
  title: "Timeline",
  button: "View timeline",
  newChip: (n: number) => `${n} new since you last wrote`,
  noneNewChip: "Nothing new since you last wrote",
  empty: (name: string) => `No notes or to-dos name ${name} yet.`,
};

export const ASK_WORDS = {
  title: "Ask",
  placeholder: "Ask your brain a question",
  send: "Ask",
  generated: "Generated",
  working: "Finding the answer in your notes",
  sources: "From your notes",
  noAnswer: "Your notes do not say. Try other words, or add a note.",
  failed: "No answer this time",
  failedBody: "The helper on your home server did not answer.",
  tryAgain: "Try again",
  findOff: "The helper is off on your home server. Find shows what your notes say.",
  askOff: "The helper is off",
  findPlaceholder: "Find notes and to-dos",
  newMark: "New since you last wrote",
  addedTo: (name: string) => `Added to ${name}`,
  undo: "Undo",
  deleted: "Deleted",
  edited: "Edited",
  addTo: (name: string) => `Add to Today and ${name}`,
};
