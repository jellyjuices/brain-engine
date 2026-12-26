import { BRAIN } from "./pairing-data.ts";
import type { Chapter } from "./onboarding-data.ts";

const INTAKE_PLACE = "+, Other, Intake";

function answers(count: number): string {
  return count === 1 ? "1 answer" : `${count} answers`;
}

function asks(who: string): string {
  return `${who} asks one question at a time, and you can stop at any time.`;
}

const CHAPTER_NAMES: Record<Chapter, string> = {
  agent: "Linked agent",
  intake: "Intake",
  devices: "Link a device",
};

export const ONBOARDING_WORDS = {
  label: "S1 · Onboarding, on the home server",
  scenario: "Show",
  rail: "Setup",
  brain: "Brain",
  chapters: CHAPTER_NAMES,
  skip: "Skip",
  next: "Next",

  welcome: "This is your home server",
  welcomeText: `This computer keeps ${BRAIN.name} and all your notes.`,

  intake: "Do your first intake",
  intakeText: asks(BRAIN.name),
  intakeClaudeText: asks("Claude"),
  intakeStart: "Pick where to start",
  work: "Start with your work",
  workHint: "Your days, your people and what comes next",
  life: "Start with your life",
  lifeHint: "Your days, your people and what matters to you",
  intakeLater: `To do this later, open ${INTAKE_PLACE}.`,

  chat: "Start in Claude",
  chatHint: "Open a new chat in the Claude desktop app and paste this message.",
  chatLabel: "First message",
  chatLine: "Start my intake",
  chatNext: "Check for an answer",
  chatBusy: "Waiting for your first answer",

  saved: (count: number) => `${answers(count)} saved`,
  noneSaved: "No answers saved",
  enough: "This is enough to start.",
  noneYet: "The next intake starts at the first question.",
  keepGoing: "Keep going",
  finish: "Finish",

  intakeDone: "Your first intake is done",
  answersAt: `Your answers are saved in ${BRAIN.name}.`,
  inbox: "To-dos and notes wait in Inbox",
  inboxHint: (name: string) => `${name} reads your answers, and you approve each one.`,
  readLater: "An agent can read your answers later",
  readLaterHint: "It adds the to-dos and notes to Inbox.",
  again: "Go on at any time",
  againHint: `Open ${INTAKE_PLACE}.`,
  againClaudeHint: "Use the same chat in Claude.",

  end: `${BRAIN.name} is ready`,
  endSome: "You can finish the other steps at any time.",
  endRows: "Your setup",
  open: `Open ${BRAIN.name}`,
  opened: "To-dos opens here",
  openedBody: "The steps that you skipped are in Settings and in +.",
  restart: "Start the mock again",
  notStarted: "Not started",
};
