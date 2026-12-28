import type { Scenario } from "./setup-frame.tsx";

export type UpdateScenario =
  | "ready"
  | "latest"
  | "badDownload"
  | "putBack"
  | "appNotOnline"
  | "checkout"
  | "plain"
  | "loading"
  | "error"
  | "offline"
  | "checkFailed";

export const UPDATE_SCENARIOS: Scenario<UpdateScenario>[] = [
  { value: "ready", label: "Update ready" },
  { value: "latest", label: "Up to date, Check now finds one" },
  { value: "badDownload", label: "Fails: damaged download" },
  { value: "putBack", label: "Fails: old version put back" },
  { value: "appNotOnline", label: "Fails: app not put online" },
  { value: "checkout", label: "Git checkout" },
  { value: "plain", label: "Copy with no release install" },
  { value: "loading", label: "Loading" },
  { value: "error", label: "Version did not load" },
  { value: "offline", label: "Offline" },
  { value: "checkFailed", label: "Check now fails" },
];

export const OLD_VERSION = "0.147.0";
export const NEW_VERSION = "0.148.0";

export const UPDATE_NOTES = `**What's new**

- Pair a new device with a QR or a code.
- Delete a lost device in Settings.
- Drag to-dos into order with less delay.`;

export const UPDATE_STEPS = [
  `Download ${NEW_VERSION}`,
  "Check the download",
  `Install it beside ${OLD_VERSION}`,
  "Update how your notes are stored",
  "Restart your home server",
  "Check that it works",
  "Put the new app online",
];

export interface UpdateFailure {
  step: number;
  retryFrom: number;
  title: string;
  reason: string;
}

export const UPDATE_FAILURES: Partial<Record<UpdateScenario, UpdateFailure>> = {
  badDownload: {
    step: 1,
    retryFrom: 0,
    title: `You still have ${OLD_VERSION}`,
    reason: "The download was damaged. Nothing changed on your home server.",
  },
  putBack: {
    step: 5,
    retryFrom: 0,
    title: `${OLD_VERSION} is back`,
    reason: `${NEW_VERSION} did not start on your home server. Your home server runs ${OLD_VERSION} again.`,
  },
  appNotOnline: {
    step: 6,
    retryFrom: 6,
    title: `Your home server has ${NEW_VERSION}, the app does not`,
    reason: "The Cloudflare sign-in ended. Sign in again on your home server, then try again.",
  },
};

export const NO_UPDATE_WORDS: Partial<Record<UpdateScenario, string>> = {
  checkout: "This engine is a git checkout. Update it with git.",
  plain:
    "This copy cannot update itself. Run setup again on your home server to get one that can. Your notes stay as they are.",
};
