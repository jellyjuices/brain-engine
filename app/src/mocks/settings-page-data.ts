export const SETTINGS_WORDS = {
  c1: "C1 · Settings page",
  views: [
    { value: "works", label: "All works" },
    { value: "update", label: "Update ready" },
    { value: "waiting", label: "Not synced" },
    { value: "away", label: "Offline" },
  ],
  connected: "Connected",
  connectedHint: "This device can reach your home server.",
  away: "Can't reach your home server",
  awayHint: "You can still read your notes and add. Your adds stay on this device and send later.",
  storage: "Storage",
  storageHint: "Notes 38 MB · Recordings 640 MB · Files 210 MB",
  storageTotal: "888 MB",
  sort: "Sort",
  states: { on: "On", off: "Off", notSetUp: "Not set up" },
  devices: "Devices",
  devicesRow: "Your devices",
  devicesHint: "Placeholder. The pairing mock shows what is inside.",
  look: "Look",
  lookRow: "Sea Glass",
  lookHint: "Name, colours, type and shapes. This part gets its own mock.",
  opens: (title: string) => `Opens ${title}`,
};

export type SortState = keyof typeof SETTINGS_WORDS.states;

export interface SortStep {
  title: string;
  sub: string;
  state: SortState;
  needsServer?: boolean;
}

export const SORT_STEPS: SortStep[] = [
  { title: "Rules", sub: "Reads the names, tags and dates you type", state: "on" },
  { title: "Word matching", sub: "Finds a subject with almost the same words", state: "on" },
  {
    title: "Meaning matching",
    sub: "Finds a subject that means the same thing",
    state: "notSetUp",
  },
  {
    title: "AI",
    sub: "Finds to-dos and notes in your journal and intake",
    state: "on",
    needsServer: true,
  },
];

export const NEEDS_SERVER = "Works again when this device reaches your home server";

export const WAITING_LINES = [
  "Add: Ask Theo about the counter samples",
  "Done: Water the seedlings",
  "Note edit: Kitchen reno",
];
