import { BRAIN } from "./pairing-data.ts";
import type { Chapter } from "./onboarding-data.ts";

function answers(count: number): string {
  return count === 1 ? "1 answer" : `${count} answers`;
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

  saved: (count: number) => `${answers(count)} saved`,

  end: `${BRAIN.name} is ready`,
  endSome: "You can finish the other steps at any time.",
  endRows: "Your setup",
  open: `Open ${BRAIN.name}`,
  opened: "To-dos opens here",
  openedBody: "The steps that you skipped are in Settings and in +.",
  restart: "Start the mock again",
  notStarted: "Not started",
};
