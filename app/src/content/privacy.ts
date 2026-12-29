function notesLocked(count: number): string {
  if (count === 0) return "No notes locked";
  return count === 1 ? "1 note locked" : `${count} notes locked`;
}

export const privacy = {
  locked: {
    mark: "Locked",
    hiddenTitle: "Locked note",
    title: "This note is locked",
    holdsWord: "It holds one of your sensitive words.",
    openWith: (finger: boolean) =>
      finger ? "Open it with your fingerprint or app password." : "Open it with your app password.",
    usePassword: "Type the app password",
    password: "App password",
    open: "Open",
    relocks: "This note locks again when you leave it.",
    count: notesLocked,
  },
  title: "Privacy",
  hint: "What AI reads, which notes lock, and how much intake saves.",
  aiOn: "AI on",
  aiOff: "AI off",
  noAgent: "No agent linked",
  awaySafe: "Locked notes stay locked. Change these when this device reaches it.",
  thePage: "the privacy choices",
  ai: {
    title: "AI",
    on: "On",
    off: "Off",
    readsClaude: (name: string) => `${name} reads the notes it needs, and they go to Anthropic`,
    readsLocal: (name: string) =>
      `${name} reads your notes on your home server, and they stay there`,
    readsApp: (name: string) =>
      `${name} reads the notes it needs, and they go to the company that runs it`,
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
      "Adds go to their place by name and word",
      "Search finds your notes by their words",
      "Voice turns into text on your home server",
    ],
    turnOff: "Turn off AI",
    keepOn: "Keep AI on",
    nowOff: "AI is off",
    nowOn: "AI is on",
    notChanged: "Your home server did not answer. AI did not change.",
  },
  intake: {
    title: "Intake summarization",
    hint: "Pick how much of each answer goes in your notes. This changes new answers only.",
    thePage: "the intake choices",
    saved: (part: string, level: string) => `${part}: ${level} for new answers`,
    notSaved: "Your home server did not answer. Nothing changed.",
    levels: {
      full: { title: "Full", sub: "Saves each answer in your own words" },
      headline: { title: "Summary", sub: "Saves one short line for each answer" },
      skip: { title: "Ignore", sub: "Saves nothing about this part" },
    },
    parts: {
      now: { title: "Now", about: "What takes up room in your head" },
      day: { title: "A real day", about: "Where you are, and with whom" },
      people: { title: "People", about: "Who gives and who takes energy" },
      values: { title: "Values and strengths", about: "What matters most to you" },
      wellbeing: { title: "Wellbeing", about: "Sleep, energy, stress and moods" },
      story: { title: "Story", about: "The chapters of your life" },
      identity: { title: "Identity", about: "The parts of who you are" },
      mindset: { title: "Mindset", about: "The thoughts that come up most" },
      future: { title: "Future", about: "Your life in 1 and 5 years" },
    },
  },
};
