import { copy } from "@/content/index.ts";
import type { Scenario } from "./setup-frame.tsx";

export type PairScenario =
  | "typed"
  | "qr"
  | "iphone"
  | "wrong"
  | "oldLink"
  | "tries"
  | "offline"
  | "setup"
  | "deleted"
  | "paired";

export const SAMPLE_CODE = "K7PQ 4MXN";

export const PAIR_SCENARIOS: Scenario<PairScenario>[] = [
  { value: "typed", label: "Typed code" },
  { value: "qr", label: "From a QR, code filled in" },
  { value: "iphone", label: "From a QR, in an iPhone browser" },
  { value: "wrong", label: "Wrong, used or old code" },
  { value: "oldLink", label: "Used or old QR" },
  { value: "tries", label: "Too many tries" },
  { value: "offline", label: "Offline" },
  { value: "setup", label: "Home server set up before pairing" },
  { value: "deleted", label: "This device was deleted" },
  { value: "paired", label: "Paired" },
];

export interface PairStart {
  code: string;
  message: string;
  info?: boolean;
  blocked?: boolean;
}

const PLAIN: PairStart = { code: "", message: "" };

export const PAIR_STARTS: Record<PairScenario, PairStart> = {
  typed: PLAIN,
  qr: { code: SAMPLE_CODE, message: "" },
  iphone: { code: SAMPLE_CODE, message: "" },
  wrong: {
    code: "K7PQ 4MXM",
    message: "That code is not right. A code works once and ends after 10 minutes.",
  },
  oldLink: {
    code: "",
    message: "That QR was used or is too old. Scan a new one or type its code.",
  },
  tries: { code: SAMPLE_CODE, message: copy.lock.tooManyMany(5), blocked: true },
  offline: { code: SAMPLE_CODE, message: "You're offline. Connect to pair.", blocked: true },
  setup: {
    code: SAMPLE_CODE,
    message: "Run setup again on your home server, then pair this device.",
    blocked: true,
  },
  deleted: {
    code: "",
    message: "This device was deleted from your brain. Changes that did not sync are cleared.",
    info: true,
  },
  paired: PLAIN,
};

export function tidyCode(typed: string): string {
  const code = typed
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8);
  return code.length > 4 ? `${code.slice(0, 4)} ${code.slice(4)}` : code;
}
