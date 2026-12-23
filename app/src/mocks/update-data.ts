export type UpdateView =
  | "loading"
  | "error"
  | "offline"
  | "git"
  | "current"
  | "ready"
  | "noInternet"
  | "running"
  | "done"
  | "failed"
  | "appFailed";

export interface UpdateStart {
  view: UpdateView;
  step?: number;
  checking?: boolean;
  slow?: boolean;
  notesOpen?: boolean;
}

export const OLD_VERSION = "0.153.0";
export const NEW_VERSION = "0.154.0";
export const CHECKED_TODAY = "today at 6:12 a.m.";
export const CHECKED_BEFORE = "yesterday at 6:12 a.m.";
export const CHECKED_NOW = "just now";

export const RESTART_STEP = 3;
export const APP_STEP = 5;

export const RELEASE_NOTES = `- Goals show each target with a box to tick.
- Today shows a birthday one week before the day.
- Find opens faster when you have many notes.
- A to-do you move keeps its date.`;
