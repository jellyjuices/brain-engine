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

function adds(n: number): string {
  return n === 1 ? "1 add" : `${n} adds`;
}

export const PAIR_WORDS = {
  scenario: "Show",
  label: "D1 · Pair this device",
  tryIt: `Mock: ${WORKING_CODE} works once. Any other code is wrong.`,
  title: "Pair this device",
  hint: "Type the code from setup, or from Settings on a paired device.",
  fromQr: "The QR filled in the code. Check the name, then pair.",
  deleted: "This device is not paired any more. Its copy of your notes is cleared.",
  waiting: (n: number) => `${adds(n)} on this device did not send. Pairing deletes them.`,
  code: "Code",
  codePlaceholder: "8 letters and numbers",
  name: "Name of this device",
  pair: "Pair this device",
  pairing: "Pairing",
  bad: "That code is wrong or has ended. Get a new code in Settings on a paired device.",
  offline: "You're offline. Connect to pair this device.",
  askTitle: (n: number) => `Pair and delete ${adds(n)}?`,
  askBody: "They are only on this device. After you pair, you cannot get them back.",
  askYes: (n: number) => `Pair and delete ${adds(n)}`,
  askNo: "Not now",
  paired: (name: string) => `Paired ${name}`,
  cleared: (n: number) => `${adds(n)} deleted`,
  openTitle: "Brain opens here",
  openBody: "The device is paired and unlocked.",
  again: "Start again",
  guideTitle: "Add Brain to your Home Screen",
  guideHint: "Do this first. Then open Brain from your Home Screen and type the code there.",
  guide: ["Tap Share in Safari", "Tap Add to Home Screen", "Open Brain and type the code"],
  yourCode: "Your code",
  stayInSafari: "Pair Safari instead",
  qr: "QR to pair a device",
  endsIn: (time: string) => `Works once. Ends in ${time}`,
  ended: "This code has ended",
  newCode: "New code",
  scan: (host: string) =>
    `Scan the QR with the new device. With no camera, open ${host} and type the code.`,
  copy: "Copy",
  copied: "Copied",
  copyLabel: (what: string) => `Copy ${what}`,
};
