export type BrainPhase = "loading" | "offline" | "offlineEmpty" | "error";

export const STATE_WORDS = {
  loading: "Loading your notes",
  addTodo: "Add a to-do",
  addSheet: { title: "Add a to-do", label: "To-do", button: "Add to-do" },
  added: "Added to To-dos. It sends when you are back online.",
  offline: {
    title: "You are offline, but your brain is still here",
    body: "The notes below are from your last sync at 9:12 a.m. If you add a to-do, it sends when you are back online.",
  },
  offlineEmpty: {
    title: "You are offline, so your brain cannot load yet",
    body: "Your notes are safe on your home server. Connect this device to the internet to load them.",
    check: "Check the connection",
    stillOffline: "Still offline. Check the Wi-Fi or mobile data on this device.",
  },
  error: {
    title: "Your notes did not load",
    body: "Your home server did not send them. Your notes are still safe there.",
    steps: [
      "Check that your home server is on.",
      "Check that it is connected to the internet.",
      "Load your notes again.",
    ],
  },
  errorAgain: {
    title: "Your notes still did not load",
    body: "Your notes are still safe on your home server.",
    steps: [
      "Open Settings to see if this device can reach your home server.",
      "If it cannot, restart your home server.",
      "Load your notes again.",
    ],
  },
  loadAgain: "Load your notes again",
  openSettings: "Open Settings",
  opensSettings: "Opens Settings",
};

let answers = true;

export function setHomeServer(on: boolean) {
  answers = on;
}

export function mockHomeServer() {
  const real = window.fetch;
  answers = true;
  window.fetch = async (input, init) =>
    String(input).startsWith("/api/")
      ? new Response(JSON.stringify({ helper: answers ? "on" : "not answering" }), { status: 200 })
      : real(input, init);
  return () => {
    window.fetch = real;
  };
}
