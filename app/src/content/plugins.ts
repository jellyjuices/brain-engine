function low(label: string): string {
  return label.charAt(0).toLowerCase() + label.slice(1);
}

export const plugins = {
  title: "Plugins",
  hint: "Tools that work with your brain.",
  used: (count: number) => (count === 0 ? "None connected" : `${count} connected`),
  states: {
    connected: "Connected",
    broken: "Needs a fix",
    planned: "Not ready yet",
  },
  yours: "your plugins",
  connected: "Connected",
  available: "Available",
  reads: "What it reads",
  changes: "What it changes in your brain",
  needs: "What you need",
  howYouConnect: "How you connect",
  connect: (title: string) => `Connect ${title}`,
  connecting: (title: string) => `Connecting ${title}`,
  steps: (title: string) => `Steps to connect ${title}`,
  next: "Next",
  finish: "Finish the setup",
  copyField: (label: string) => `Copy the ${low(label)}`,
  copyAgain: (label: string) => `Copy the ${low(label)} again`,
  copied: (label: string) => `Copied the ${low(label)}`,
  copyFailed: (label: string) => `Could not copy the ${low(label)}. Try again.`,
  lineChanged: (label: string) => `${label} changed. Copy it again.`,
  paste: (to?: string) => (to ? `Paste it into ${to}` : "Paste it"),
  keyKept: "Saved. Type a new key to change it.",
  badAddress: "Start the address with http:// or https://.",
  nowConnected: (title: string) => `${title} is connected`,
  settings: "Settings",
  hidden: "Hidden",
  keyOnServer: "Saved on your home server",
  change: (label: string) => `Change the ${low(label)}`,
  saved: (label: string) => `Saved the ${low(label)}`,
  notSaved: "This change is not saved. Try again.",
  disconnect: (title: string) => `Disconnect ${title}`,
  disconnectAsk: (title: string) => `Disconnect ${title}?`,
  keep: "Keep it connected",
  disconnected: (title: string) => `${title} is disconnected`,
  broken: (title: string, label: string) =>
    `${title} does not work, because the ${low(label)} does not start with http:// or https://.`,
  stale: (title: string) =>
    `${title} still uses the old setup, because you changed a value. Copy the new line and paste it again.`,
  fixAddress: (address: string) => `Use ${address}`,
  fixing: "Checking the address",
  fixed: (title: string) => `${title} is connected again`,
  notReady: (title: string) => `You cannot connect ${title} in this version.`,
  notReadyNow: (title: string) =>
    `Today your home server reads ${title} links only if you gave it a key in its setup. Each link still opens from your notes and to-dos.`,
  offlineBody:
    "Your plugins run on your home server, so they show here when this device reaches it. Check that the home server is on and that this device has internet.",
  checking: "Checking the home server",
  stillOffline: "Your home server did not answer",
};
