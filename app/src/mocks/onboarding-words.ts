import { BRAIN } from "./pairing-data.ts";
import type { Chapter } from "./onboarding-data.ts";

const INTAKE_PLACE = "+, Other, Intake";

function answers(count: number): string {
  return count === 1 ? "1 answer" : `${count} answers`;
}

const CHAPTER_NAMES: Record<Chapter, string> = {
  agent: "Linked agent",
  intake: "First intake",
  devices: "Devices",
};

export const ONBOARDING_WORDS = {
  label: "S1 · Onboarding, on the home server",
  scenario: "Show",
  rail: "Setup",
  brain: "Your brain",
  chapters: CHAPTER_NAMES,
  skip: "Skip",

  welcome: `${BRAIN.name} is on this computer`,
  welcomeText:
    "This computer is now your home server. It keeps the one copy of your brain, with the name and the look that you picked.",
  start: "Go on with setup",

  nextIntake: "Go to the first intake",
  nextDevices: "Go to devices",
  nextEnd: "See your setup",

  intake: "Do your first intake",
  intakeText: `${BRAIN.name} asks about you, one question at a time. Each answer is saved, and you can stop at any time.`,
  intakeClaudeText: `Claude asks about you in a chat, one question at a time. Each answer is saved in ${BRAIN.name}, and you can stop at any time.`,
  intakeStart: "Choose where to start",
  work: "Start with your work",
  workHint: "Your days, your people and what comes next at work",
  life: "Start with your life",
  lifeHint: "Your days, your people and what matters to you",
  intakeLater: `If you skip this, open ${INTAKE_PLACE} to do it later.`,
  intakeNext: "Start in Claude",

  chat: "Start the intake in Claude",
  chatHint: "In the Claude desktop app, open a new chat and paste this message.",
  chatLabel: "First message",
  chatLine: "Start my intake",
  chatNext: "Look for my first answer",
  chatBusy: "Waiting for your first answer",

  saved: (count: number) => `${answers(count)} saved`,
  noneSaved: "No answers saved",
  enough: "This is enough to start. You can keep going now or later.",
  noneYet: "You can keep going now or later. The first question stays the same.",
  keepGoing: "Keep going",
  finish: "Finish",

  intakeDone: {
    local: (name: string) =>
      `${name} now looks for to-dos and notes in them. What it finds waits in Inbox for you to approve.`,
    claude: `They are in ${BRAIN.name}, on this computer. Go on in the same chat at any time.`,
    none: `They are in ${BRAIN.name}, on this computer. An agent can look for to-dos and notes in them after you link one.`,
  },
  facts: "What is true now",
  again: "To go on with the intake",
  againHint: `Open ${INTAKE_PLACE}. It starts at the next question.`,

  end: `${BRAIN.name} is ready`,
  endAll: "All of setup is done. This is what is true now.",
  endSome: "You can use it now, and finish the other steps at any time.",
  endRows: "Your setup",
  open: `Open ${BRAIN.name}`,
  opened: "To-dos opens here",
  openedBody: "Setup does not show again. The steps that you skipped stay in Settings and in +.",
  restart: "Start the mock again",
  notStarted: "Not started",
};
