import type { Scenario } from "./setup-frame.tsx";

export type OnlineScenario =
  | "start"
  | "loading"
  | "offline"
  | "signInFailed"
  | "taken"
  | "stepFailed"
  | "scan"
  | "codeEnded"
  | "settingsNew"
  | "settingsOnline";

export const ONLINE_SCENARIOS: Scenario<OnlineScenario>[] = [
  { value: "start", label: "After the first intake" },
  { value: "loading", label: "Loading" },
  { value: "offline", label: "Home server has no internet" },
  { value: "signInFailed", label: "Cloudflare sign-in did not finish" },
  { value: "taken", label: "Name taken" },
  { value: "stepFailed", label: "A step fails" },
  { value: "scan", label: "Online, scan the QR" },
  { value: "codeEnded", label: "Code ended" },
  { value: "settingsNew", label: "In Settings, not online" },
  { value: "settingsOnline", label: "In Settings, online" },
];

export const ONLINE_TITLE = "Use it on your phone";

export const RUN_STEPS = [
  "Make a private path to your home server",
  "Connect your home server to it",
  "Make the Inbox that holds adds while your home server is off",
  "Put the app online",
  "Check that the app reaches your home server",
];

export const RUN_REASON = "Cloudflare did not answer. The steps before this one are kept.";

export interface OnlineStep {
  question: string;
  hint: string;
}

export const ONLINE_STEPS: [OnlineStep, ...OnlineStep[]] = [
  {
    question: "Sign in to Cloudflare",
    hint: "Your notes stay on your home server. Cloudflare connects your devices to it. A free account is enough.",
  },
  {
    question: "Pick your address and password",
    hint: "You open the address on your devices and unlock with the password.",
  },
  { question: "Put your brain online", hint: "This takes a few minutes. Keep this page open." },
  {
    question: "Scan this with your phone",
    hint: "Open the camera on your phone and point it at the QR.",
  },
  {
    question: "Add Brain to your AI app",
    hint: "Your AI app can then add to your brain and find notes from anywhere.",
  },
];

const FIRST_STEPS: Partial<Record<OnlineScenario, number>> = {
  taken: 1,
  stepFailed: 2,
  scan: 3,
  codeEnded: 3,
  settingsOnline: 3,
};

export function firstStep(scenario: OnlineScenario): number {
  return FIRST_STEPS[scenario] ?? 0;
}
