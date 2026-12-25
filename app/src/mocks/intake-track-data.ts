export type MockTrack = "self" | "work";

export interface MockPhase {
  name: string;
  questions: string[];
}

export const PHASES: Record<MockTrack, MockPhase[]> = {
  work: [
    {
      name: "Work dump",
      questions: ["What is on your plate at work? Type anything, one per line."],
    },
    { name: "Work map", questions: ["What are all the hats you wear for work right now?"] },
    {
      name: "Work day",
      questions: [
        "Walk me through your last work day, from the first message.",
        "Which part of that day gave you energy?",
      ],
    },
    {
      name: "Work people",
      questions: ["Who shaped how you work? Think of bosses, mentors, clients and peers."],
    },
    { name: "Flow moments", questions: ["Tell me about a time at work you felt fully yourself."] },
    { name: "Work values", questions: ["What do people come to you for at work?"] },
    { name: "Career story", questions: ["If your work life were chapters, what would they be?"] },
    {
      name: "Fear and desire",
      questions: ["What are your biggest fears about work? Your biggest wishes?"],
    },
    {
      name: "Work mindset",
      questions: ["What do you tell yourself about your work on a hard day? On a good day?"],
    },
    {
      name: "Work future",
      questions: ["Picture your work a year from now, going well. What do you see?"],
    },
  ],
  self: [
    { name: "Brain dump", questions: ["What is on your mind? Type anything, one per line."] },
    {
      name: "Now",
      questions: [
        "If you wrote a short overview of your life right now, what would you put in it?",
        "What three words say who you are right now?",
      ],
    },
    { name: "A real day", questions: ["Walk me through yesterday, from waking up."] },
    {
      name: "People",
      questions: [
        "Who are the people you are in touch with most?",
        "Who shaped how you see yourself, for good or bad?",
      ],
    },
    { name: "Context", questions: ["What is the setup of your life: work, home, money, city?"] },
    { name: "Values", questions: ["When do you feel most like yourself?"] },
    {
      name: "Body and mind",
      questions: ["How is your body doing these days? How is your head?"],
    },
  ],
};

export interface MockStart {
  track: MockTrack;
  phase: number;
  covered: MockTrack[];
  saved?: number;
}

export const STARTS: Record<string, MockStart> = {
  work: { track: "work", phase: 2, covered: [] },
  self: { track: "self", phase: 3, covered: [] },
  covered: { track: "work", phase: PHASES.work.length, covered: ["work"], saved: 3 },
  handed: { track: "self", phase: 0, covered: ["work"] },
  empty: { track: "work", phase: 2, covered: [] },
};

export const ASKED = { about: "Studio move", question: "Does the kiln fit through the new door?" };
