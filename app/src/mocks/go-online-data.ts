export type OnlineScene =
  "intake" | "settings" | "claude" | "signIn" | "offline" | "prepare" | "publish" | "privateLine";

export const ONLINE_SCENES: { value: OnlineScene; label: string }[] = [
  { value: "intake", label: "After the intake" },
  { value: "settings", label: "In Settings" },
  { value: "claude", label: "Claude has the token" },
  { value: "signIn", label: "Sign-in fails" },
  { value: "offline", label: "No network" },
  { value: "prepare", label: "A step fails" },
  { value: "publish", label: "Put online fails" },
  { value: "privateLine", label: "Private line fails" },
];

export interface Problem {
  what: string;
  safe: string;
  next: string;
}

export interface RunItem {
  title: string;
  problem: Problem;
}

const NOTHING_ONLINE = "Your notes are safe, and nothing is online yet.";
const APP_ONLINE = "Your notes are safe, and no device can open them yet.";
const DEVICE_PLACE = "Settings, Home server, Link a device";

function runItem(title: string, what: string, safe = NOTHING_ONLINE): RunItem {
  const next = "The finished steps stay, so try again now or finish later.";
  return { title, problem: { what, safe, next } };
}

export const PREPARE: RunItem[] = [
  runItem("Make a private line", "Cloudflare did not answer."),
  runItem("Connect the line to your brain", "Cloudflare did not connect the line."),
  runItem("Make an Inbox for new changes", "Cloudflare did not make the Inbox."),
  runItem("Save the keys", "Cloudflare did not save the keys."),
];

export const PUBLISH: RunItem[] = [
  runItem("Build the app", "Your home server could not build the app."),
  runItem("Send the app to Cloudflare", "Cloudflare did not accept the app."),
  runItem("Save the address", "Your home server did not save the address.", APP_ONLINE),
  runItem(
    "Open the private line",
    "The private line to your home server did not open.",
    APP_ONLINE,
  ),
];

export const FAIL_AT: Partial<Record<OnlineScene, { prepare?: number; publish?: number }>> = {
  prepare: { prepare: 1 },
  publish: { publish: 1 },
  privateLine: { publish: 3 },
};

export const SIGN_IN_PROBLEMS: Record<"failed" | "offline", Problem> = {
  failed: {
    what: "Cloudflare did not confirm the sign-in.",
    safe: NOTHING_ONLINE,
    next: "Open the sign-in page again and finish there.",
  },
  offline: {
    what: "The sign-in page did not open.",
    safe: NOTHING_ONLINE,
    next: "Connect your home server to the internet, then try again.",
  },
};

export const ONLINE_WORDS = {
  label: "G1 · Link a device, on the home server",
  title: "Link a device",
  stepOf: (n: number, count: number) => `Step ${n} of ${count}`,
  next: "Next",
  skip: "Skip",
  tryAgain: "Try again",
  finishLater: "Finish later",
  later: `To go on, open ${DEVICE_PLACE}.`,
  stopped: "One step did not finish",
  intro: {
    title: "Link a device",
    text: "Read and add from your phone, tablet or laptop.",
    later: `To do this later, open ${DEVICE_PLACE}.`,
  },
  goOn: {
    title: "Finish linking your device",
    where: "Where you stopped",
    notReady: {
      text: "Next, set up the connection to Cloudflare.",
      title: "Your notes are safe",
      sub: "Nothing is online yet.",
    },
    ready: {
      text: "Next, put your brain online.",
      title: "The connection is ready",
      sub: "Nothing is online yet.",
    },
    online: {
      text: "Next, link your first device.",
      title: "Your brain is online",
      sub: "No device is linked yet.",
    },
  },
  done: {
    device: (name: string) => `${name} is linked`,
    noDevice: "Your brain is online",
    facts: "Good to know",
    address: "This is the address of your brain.",
    keepOn: "Keep your home server on",
    keepOnHint: "When it is off, your changes sync later.",
    more: "Link more devices",
    moreHint: "Open Settings, Devices.",
  },
  signIn: {
    next: "Connect to Cloudflare",
    busy: "Waiting for the Cloudflare sign-in",
    open: "Open the sign-in page",
    finish: "Sign in to Cloudflare",
    finishHint: "Finish in the browser window that opened.",
    failed: "The sign-in did not finish",
    offline: "No internet connection",
  },
  route: {
    label: "Your devices connect through Cloudflare to your home server, which keeps your notes.",
    devices: "Your devices",
    devicesRole: "Read and add",
    cloudflare: "Cloudflare",
    cloudflareRole: "Connects them",
    server: "Home server",
    serverRole: "Keeps your notes",
  },
  facts: {
    label: "What you need and what stays private",
    free: "You need a free Cloudflare account",
    freeHint: "You do not need a domain.",
    lock: "Only devices you link can open your brain",
    lockHint: "Each one needs a code and your password.",
    stay: "Your notes stay on your home server",
    stayHint: "When it is off, Cloudflare holds your new changes until it is on.",
  },
  prepare: {
    question: "Set up the connection",
    hint: "Nothing goes online yet.",
    next: "Set up the connection",
    busy: "Setting up the connection",
    done: "The connection is ready",
    doneHint: "Next, pick an address and a password.",
  },
  address: {
    question: "Pick an address and password",
    hint: "You need both to open your brain on a device.",
    account: "Name in your address",
    preview: (host: string) => `Your address: ${host}`,
    haveDomain: "Use your own domain",
    noDomain: "Use the free address",
    domain: "Address on your domain",
    password: "App password",
    again: "App password again",
    notSame: "The two passwords are not the same.",
  },
  publish: {
    question: "Put your brain online",
    hint: (host: string) => `Only a device that you link can open ${host}.`,
    next: "Put your brain online",
    busy: "Putting your brain online",
    done: "Your brain is online",
    doneHint: "Next, link your first device.",
  },
  link: {
    question: "Link your first device",
    busy: "Waiting for your device",
    device: "iPhone",
    seconds: 8,
  },
  door: {
    question: "Link your AI app",
    hint: "In your AI app, add a connector and paste both lines.",
    notes: "Before you leave this page",
    address: "Address",
    token: "Token",
    tokenHint: "Copy the token now, because it shows only once.",
    domainHint: "Your AI app asks you to sign in with your email.",
    private: "What it reads goes to its company and may not stay private.",
    kept: "Claude has the token",
    keptHint: "Use the same token in your AI app.",
    newToken: "Make a new token",
    replaced: "The old token stopped, so paste this one in Claude too.",
  },
  notSetUp: "Not set up",
  notFinished: "Not finished",
  tryIt: "Mock: the QR step waits 8 seconds, then acts as if your device is linked.",
  online: (name: string) => `${name} is online`,
};
