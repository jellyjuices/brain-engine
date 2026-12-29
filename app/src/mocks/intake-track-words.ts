export const TRACK_WORDS = {
  title: "J1 · One question at a time on Intake",
  scenario: "Scenario",
  scenarios: [
    { value: "work", label: "Work" },
    { value: "self", label: "Life" },
    { value: "covered", label: "Track covered" },
    { value: "handed", label: "After hand-off" },
    { value: "empty", label: "No questions" },
    { value: "asked", label: "Open question" },
  ],
  kept: "The words you typed stay with this question on this device.",
  keepGoing: "Keep going",
  skipped: "Skipped. Your words stay with the question.",
  askedSaved: (about: string) => `Answer saved to ${about}`,
  askedOpen: (about: string) => `The question stays open on ${about}`,
  goTo: (about: string) => `Go to ${about}`,
  said: "The best part was the hour before anyone else was online.",
};
