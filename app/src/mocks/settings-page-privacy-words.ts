import type { Agent } from "./settings-page-data.ts";

function countOf(count: number, one: string, many: string): string {
  return count === 1 ? `1 ${one}` : `${count} ${many}`;
}

function notesLocked(count: number): string {
  return count === 0 ? "No notes locked" : `${countOf(count, "note", "notes")} locked`;
}

export const PRIVACY_WORDS = {
  title: "Privacy",
  hint: "What AI reads, which notes lock, and what intake writes down.",
  aiOn: "AI on",
  aiOff: "AI off",
  noAgent: "No agent linked",
  awaySafe: "Locked notes stay locked. Change these when this device reaches it.",
};

export const AI_WORDS = {
  title: "AI",
  on: "On",
  off: "Off",
  reads: ({ id, name }: Agent) =>
    id === "claude"
      ? `${name} reads the notes it needs, and they go to Anthropic`
      : `${name} reads your notes on your home server, and they stay there`,
  readsNone: "No AI reads your notes",
  noAgent: "No AI reads your notes, because no agent is linked",
  offAsk: "Turn off AI?",
  offBody: "No AI reads any of your notes after this.",
  stops: "Stops",
  stopped: [
    "To-dos and notes from your journal and intake",
    "Answers in Search",
    "Matches by meaning in adds and Search",
    "The link to your AI app",
  ],
  stays: "Still works",
  staying: [
    "Adds find their place by name and word",
    "Search finds your notes by their words",
    "Voice turns into text on your home server",
  ],
  turnOff: "Turn off AI",
  keepOn: "Keep AI on",
  nowOff: "AI is off",
  nowOn: "AI is on",
  agentOff: "Your linked agent reads nothing. Turn AI on in Privacy.",
};

export const SENSITIVE_WORDS = {
  title: "Sensitive words",
  hint: "A note that holds one of these words is locked, and AI never reads it.",
  none: "No sensitive words",
  noneBody:
    "Add a word, such as a name or an illness. Each note that holds it opens only with your fingerprint or app password.",
  summary: (words: number, locked: number) =>
    words === 0 ? "No words" : `${countOf(words, "word", "words")} · ${notesLocked(locked)}`,
  quoted: (word: string) => `“${word}”`,
  notesLocked,
  add: "Add a word",
  sheetTitle: "Add a sensitive word",
  label: "Word",
  addYes: "Add word",
  matches: "Brain looks for the whole word, in capital or small letters.",
  onList: (word: string) => `“${word}” is on your list already.`,
  locksNone: "No note holds this word now. A new note that holds it will lock.",
  locks: (count: number, all: number) =>
    `${count} of your ${all} notes ${count === 1 ? "holds" : "hold"} this word and will lock.`,
  tooMany: "Type a full name or a phrase to lock fewer.",
  added: (word: string, count: number) => `Added “${word}” · ${notesLocked(count)}`,
  noNotes: "No note holds this word",
  noNotesBody: "A new note that holds it will lock.",
  delete: "Delete word",
  deleteAsk: (word: string) => `Delete “${word}”?`,
  opens: (count: number) =>
    `${countOf(count, "note opens", "notes open")} without the lock after this, and AI can read ${count === 1 ? "it" : "them"} when AI is on.`,
  staysLocked: (count: number) =>
    `${countOf(count, "note stays", "notes stay")} locked because of another word.`,
  opensNone: "New notes that hold it will not lock.",
  keep: "Keep word",
  deleted: (word: string) => `Deleted “${word}”`,
};

function openWith(finger: boolean): string {
  return finger
    ? "Open it with your fingerprint or app password."
    : "Open it with your app password.";
}

export const LOCKED_WORDS = {
  locked: "Locked",
  hiddenTitle: "Locked note",
  title: "This note is locked",
  body: (finger: boolean) => `It holds one of your sensitive words. ${openWith(finger)}`,
  listTitle: "Your sensitive words are locked",
  listBody: (finger: boolean) =>
    `This page shows what you want to keep private. ${openWith(finger)}`,
  usePassword: "Type the app password",
  password: "App password",
  open: "Open",
  relocks: "This note locks again when you leave it.",
};

export const WRITES_WORDS = {
  title: "What intake writes down",
  hint: "This changes new answers only. The answers in your notes stay as they are.",
  summary: (less: number, all: number) =>
    less === 0 ? "All of it" : `Writes less for ${less} of ${all} parts`,
  ask: (part: string) => `${part}: what intake writes down`,
};
