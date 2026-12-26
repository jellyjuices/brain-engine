export const states = {
  loading: (what: string) => `Loading ${what}…`,
  errorTitle: (what: string) => `Could not load ${what}`,
  errorBody: "Try again, or reload the app.",
  offlineTitle: "You are offline",
  offlineWithCopy: (time: string) => `Showing the copy on this device. Last synced ${time}.`,
  offlineNoCopy: "Nothing is on this device yet. Connect to load it.",
  offlineWrites: "You are offline. Your adds stay on this device and sync later.",
  yourNotes: "your notes",
  thisNote: "this note",
  problem: "Problem",
  stepBusy: "In progress",
  stepWaiting: "Not started",
  stepFailed: "Stopped",
  stepCurrent: "You are here",
  stepLater: "Not done yet",
};

export function stateTitle(
  kind: "empty" | "loading" | "error" | "offline",
  what: string = states.yourNotes,
): string | undefined {
  if (kind === "loading") return states.loading(what);
  if (kind === "error") return states.errorTitle(what);
  if (kind === "offline") return states.offlineTitle;
  return undefined;
}
