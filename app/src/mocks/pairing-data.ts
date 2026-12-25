export const BRAIN = {
  name: "Ottilie",
  account: "otter-lane",
  domain: "brain.example.com",
  doorAtDomain: "https://brain-mcp.example.com/mcp",
  localDoor: "http://127.0.0.1:4747/mcp",
  token: "sample-token-7f2c-91ab-44de-made-up",
};

export function workersHost(account: string): string {
  return `brain.${account}.workers.dev`;
}

export const CODES = ["7KQM 4TXB", "R2HW 9CNE", "M6PA 3VJD"];
export const WORKING_CODE = CODES[0]!;
export const CODE_SECONDS = 10 * 60;
export const LAST_SECONDS = 60;
export const WAITING_ADDS = 3;

const GROUP = 4;
const CODE_LENGTH = 8;

export function asCode(typed: string): string {
  const letters = typed
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, CODE_LENGTH);
  return letters.length > GROUP ? `${letters.slice(0, GROUP)} ${letters.slice(GROUP)}` : letters;
}

export type PairScene = "fresh" | "qr" | "safari" | "deleted" | "waiting" | "offline" | "tooMany";

export const PAIR_SCENES: { value: PairScene; label: string }[] = [
  { value: "fresh", label: "New device" },
  { value: "qr", label: "From the QR" },
  { value: "safari", label: "Safari on iPhone" },
  { value: "deleted", label: "Deleted device" },
  { value: "waiting", label: "Adds wait" },
  { value: "offline", label: "No network" },
  { value: "tooMany", label: "Too many tries" },
];

function timeLeft(seconds: number): string {
  if (seconds === 0) return "0 minutes left";
  if (seconds > LAST_SECONDS) return `${Math.ceil(seconds / 60)} minutes left`;
  return `Last minute: ${seconds} ${seconds === 1 ? "second" : "seconds"} left`;
}

export const PAIR_WORDS = {
  scenario: "Show",
  scan: "Scan the QR with the camera of the new device.",
  typeAt: (host: string) => `With no camera, open ${host} on the new device and type this code.`,
  qr: "QR to link a device",
  time: "Time left for this code",
  timeLeft,
  newCode: "Make a new code",
  oldStops: "The code above stops when you make a new one.",
  ended: "This code has ended",
  endedWhy: "A code works once, for 10 minutes.",
  endedSafe: "No device used this code.",
  afterEnd: "Make a new code to link a device",
  copy: "Copy",
  copied: "Copied",
  copyLabel: (what: string) => `Copy ${what}`,
};
