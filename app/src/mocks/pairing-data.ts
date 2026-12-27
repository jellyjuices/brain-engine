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

function timeLeft(seconds: number): string {
  if (seconds > LAST_SECONDS) return `New code in ${Math.ceil(seconds / 60)} minutes`;
  return `New code in ${seconds} ${seconds === 1 ? "second" : "seconds"}`;
}

export const PAIR_WORDS = {
  scenario: "Show",
  scan: "Scan this QR code with your new device.",
  typeAt: (host: string) => `Or open ${host} on the new device and type this code.`,
  qr: "QR code to link a device",
  time: "Time until a new code",
  timeLeft,
  changed: (code: string) => `The new code is ${code}.`,
  copy: "Copy",
  copied: "Copied",
  copyLabel: (what: string) => `Copy ${what}`,
};
