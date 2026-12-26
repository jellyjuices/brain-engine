export const states = {
  loading: (what: string) => `Loading ${what}…`,
  errorTitle: (what: string) => `Could not load ${what}`,
  errorBody: "Try again, or reload the app.",
  offlineTitle: "You are offline",
  offlineWithCopy: (time: string) => `Showing the copy on this device. Last synced ${time}.`,
  offlineNoCopy: "Nothing is on this device yet. Connect to load it.",
  offlineWrites: "You are offline. Your adds stay on this device and sync later.",
  offlineSign: "Offline",
  stillOffline: "You are still offline. Check the Wi-Fi or mobile data on this device.",
  notesOfflineTitle: "You are offline, so your notes cannot load yet",
  notesOfflineBody:
    "Your notes are safe on your home server. Connect this device to the internet to load them.",
  notesError: {
    title: "Could not load your notes",
    body: "Your home server did not send them. Your notes are still safe there.",
    steps: [
      "Check that your home server is on.",
      "Check that it is connected to the internet.",
      "Try again.",
    ],
  },
  notesErrorAgain: {
    title: "Still could not load your notes",
    body: "Your notes are still safe on your home server.",
    steps: [
      "Open Settings to see if this device can reach your home server.",
      "If it cannot, restart your home server.",
      "Try again.",
    ],
  },
  openSettings: "Open Settings",
  addTodo: "Add a to-do",
  addTodoSheet: { title: "Add a to-do", label: "To-do", button: "Add to-do" },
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
