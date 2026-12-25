import { copy } from "@/content/index.ts";
import type { LockAfterId } from "@/lib/lock/lock-after.ts";

export type SettingsView = "works" | "update" | "waiting" | "plugin" | "away" | "fresh";
export type SortState = "on" | "off" | "notSetUp";

export interface SortStep {
  title: string;
  sub: string;
  state: SortState;
}

export interface Agent {
  id: string;
  name: string;
  from: string;
}

export const SETTINGS_WORDS = {
  c1: "C1 · Settings",
  views: [
    { value: "works", label: "All works" },
    { value: "update", label: "Update ready" },
    { value: "waiting", label: "Not synced" },
    { value: "plugin", label: "Plugin fault" },
    { value: "away", label: "Offline" },
    { value: "fresh", label: "New brain" },
  ],
  leave: "Goes back to the page before Settings",
  opensMock: (title: string, label: string) => `Opens ${title}, mock ${label}`,
  opensQuiz: "Opens the quiz from the first setup",
  needsYou: "Needs you",
  notSetUp: "Not set up",
  needsServer: "Works again when this device reaches your home server",
  states: { on: "On", off: "Off", notSetUp: "Not set up" },
};

export const SERVER_WORDS = {
  hint: "The computer that holds your brain.",
  connected: "Connected",
  lastReached: "Last reached today at 14:20",
  online: "Home server connected",
  away: "Home server not connected",
  connectedHint: "This device can reach your home server.",
  awayTitle: "This device cannot reach your home server",
  awaySafe: "You can read your notes and add. Your adds stay on this device and send later.",
  awayDo: "Check that the home server is on and that this device has internet.",
  checkAgain: "Check again",
  stillAway: "Your home server did not answer. Your adds stay on this device.",
  version: "Version",
  restart: "Restart Brain",
  restartHint: "Use this if your home server is slow or does not answer.",
  restarting: "Restarting Brain",
  restartAsk: "Restart Brain on your home server?",
  restarted: "Brain restarted on your home server",
  link: "Link a device",
  linkHint: "Use Brain away from your home server.",
  brainOnline: "Your brain is online",
};

export const STORAGE_WORDS = {
  title: "Storage",
  hint: "The space your brain uses on your home server.",
};

const STORAGE_PARTS = [
  { title: "Recordings", sub: "Audio from your journal and intake", mb: 640 },
  { title: "Files", sub: "Resources you added", mb: 210 },
  { title: "Notes", sub: "Subjects, journal and to-dos", mb: 38 },
];
const FRESH_MB = [0, 0, 2];

export const LOCAL_AGENTS: Agent[] = [
  { id: "large", name: "qwen3.6:35b-mlx", from: "Ollama" },
  { id: "small", name: "qwen3.5:9b-mlx", from: "Ollama" },
];
export const CLAUDE_AGENT: Agent = { id: "claude", name: "Claude", from: "AI app" };

export const AGENT_WORDS = {
  title: "Linked agent",
  linkFirst: "Link an agent",
  linkFirstHint: "It runs your intake and reads your journal.",
  hint: "The model or AI app that runs your intake and reads your journal.",
  local: "On your home server",
  localPrivacy: (from: string) => `${from} · Your notes stay on your home server`,
  apps: "AI app",
  appPrivacy: "The notes it reads go to Anthropic",
  linked: (name: string) => `${name} is now your linked agent`,
  ask: "Link Claude?",
  askBody:
    "Claude reads the notes it needs, and those notes go to Anthropic. A model on your home server keeps all notes there.",
  askYes: "Link Claude",
  keep: "Keep this agent",
  details: "Address and token",
  detailsRow: "Your AI app needs these to reach your brain",
  detailsHint: "Paste these into your AI app to link it to your brain.",
  address: "Address",
  token: "Token",
  tokenKept: "The token shows only when you make it.",
  newToken: "Make a new token",
  tokenAsk: "Make a new token?",
  tokenAskBody: "The old token stops at once. Each AI app that uses it needs the new one.",
  tokenOnce: "Copy the token now, because it shows only this time.",
};

export const DEVICE_WORDS = {
  devices: "Your devices",
  devicesHint: "Each device that can open your brain.",
  count: "3 devices",
  none: "No device linked",
  noneTitle: "No device is linked",
  noneBody: "Link a device to read your notes and add when you are away from your home server.",
  thisHint: "These choices change only this device.",
  lock: "Lock",
  lockHint: "Keeps your notes private when someone else has this device.",
  locksAfter: (time: string) => `Locks after ${time}`,
  neverLocks: "Never locks",
  finger: (on: boolean) => (on ? "Fingerprint on" : "Fingerprint off"),
  unsent: (count: number) => (count === 1 ? "1 change not synced" : `${count} changes not synced`),
  unsentSub: "On this device only",
  unsentAway: "Waits for your home server",
  unsentAwayHint: "These changes send when this device reaches your home server.",
};

export const PLUGIN_ROOT = {
  title: "Plugins",
  hint: "Tools that work with your brain.",
  used: "2 connected",
  none: "None connected",
  fault: "Hex voice input needs a fix",
  faultSub: "The address to send to is not correct.",
};

export const SORT_WORDS = {
  title: "Sorting",
  hint: "How Brain finds the place for each thing you add.",
  on: (on: number, all: number) =>
    on === all ? `All ${all} steps on` : `${on} of ${all} steps on`,
  linkFirst: "Link an agent in Home server to use this step",
};

export const SORT_STEPS: SortStep[] = [
  { title: "Rules", sub: "Reads the names, tags and dates you type", state: "on" },
  { title: "Word matching", sub: "Finds a subject with almost the same words", state: "on" },
  { title: "Meaning matching", sub: "Finds a subject that means the same thing", state: "on" },
  { title: "AI", sub: "Finds to-dos and notes in your journal and intake", state: "on" },
];

export const WAITING_LINES = [
  "Add: Ask Theo about the counter samples",
  "Done: Water the seedlings",
  "Note edit: Kitchen reno",
];

export function storageParts(fresh: boolean) {
  return fresh ? STORAGE_PARTS.map((part, i) => ({ ...part, mb: FRESH_MB[i]! })) : STORAGE_PARTS;
}

export function storageTotal(fresh: boolean): string {
  return sizeText(storageParts(fresh).reduce((sum, { mb }) => sum + mb, 0));
}

export function lockText(after: LockAfterId): string {
  const time = copy.settings.lockAfterOptions[after];
  return after === "never" ? DEVICE_WORDS.neverLocks : DEVICE_WORDS.locksAfter(time);
}

export function sizeText(mb: number): string {
  return `${mb} MB`;
}

export function sortSteps(away: boolean, hasAgent: boolean): SortStep[] {
  return SORT_STEPS.map((step) => {
    if (step.title !== "AI") return step;
    if (!hasAgent) return { ...step, state: "notSetUp", sub: SORT_WORDS.linkFirst };
    return away ? { ...step, state: "off", sub: SETTINGS_WORDS.needsServer } : step;
  });
}
