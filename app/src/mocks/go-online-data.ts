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

const NOTHING_ONLINE = "Your notes are safe on your home server. Nothing is online yet.";
const APP_ONLINE =
  "Your notes are safe on your home server. No device is linked yet, so nobody can open them.";
const DEVICE_PLACE = "Settings, Home server, Link a device";
const LATER = `To do it later, open ${DEVICE_PLACE}.`;

function runItem(title: string, what: string, safe = NOTHING_ONLINE): RunItem {
  return { title, problem: { what, safe, next: `Try this step again. ${LATER}` } };
}

export const PREPARE: RunItem[] = [
  runItem(
    "Make a private line to your home server",
    "Cloudflare did not answer, so there is no private line yet.",
  ),
  runItem(
    "Connect the line to your brain",
    "Cloudflare made the private line but did not connect it to your brain.",
  ),
  runItem(
    "Make an Inbox for adds while your home server is off",
    "Cloudflare did not make the Inbox.",
  ),
  runItem("Save the keys for the connection", "Cloudflare did not save the keys."),
];

export const PUBLISH: RunItem[] = [
  runItem("Build the app", "Your home server could not build the app."),
  runItem(
    "Send the app to Cloudflare",
    "Cloudflare did not accept the app, so your devices cannot open your brain yet.",
  ),
  runItem(
    "Save the address on your home server",
    "The app is online, but your home server did not save its address.",
    APP_ONLINE,
  ),
  runItem(
    "Open the private line",
    "The app is online, but the private line to your home server did not open.",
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
    what: "The Cloudflare sign-in in the browser did not finish.",
    safe: NOTHING_ONLINE,
    next: `Open the sign-in page again and finish there. ${LATER}`,
  },
  offline: {
    what: "This computer has no internet, so the sign-in page did not open.",
    safe: NOTHING_ONLINE,
    next: `Connect this computer to the internet, then try again. ${LATER}`,
  },
};

export const ONLINE_WORDS = {
  label: "G1 · Link a device, on the home server",
  title: "Link a device",
  stepOf: (n: number, count: number) => `Step ${n} of ${count}`,
  next: "Next",
  tryAgain: "Try again",
  finishLater: "Finish later",
  later: `To go on, open ${DEVICE_PLACE}.`,
  stopped: "One step did not finish",
  intro: {
    title: "Link a device?",
    text: "Read and add to your brain from your phone, tablet or laptop. This computer keeps your notes.",
    next: "Link a device",
    later: `If you skip this, open ${DEVICE_PLACE} to do it later.`,
  },
  goOn: {
    title: "Link a device is not finished",
    notReady:
      "The connection to Cloudflare is not ready, and nothing is online yet. Your notes are safe on this computer.",
    ready:
      "The connection to Cloudflare is ready, but no device can open your brain yet. Next, put it online with an address and a password.",
    online: "Your brain is online, but no device is linked yet. Next, link your first device.",
    next: "Go on",
  },
  done: {
    device: (name: string) => `${name} is linked`,
    noDevice: "Your brain is online",
    text: (host: string) => `Its address is ${host}. Open it there with your app password.`,
    facts: "What is true now",
    more: "To link more devices",
    moreHint: "Open Settings, Your devices, Add a device.",
    keepOn: "Keep this computer on",
    keepOnHint: "When it is off, what you add waits until it is on again.",
    agent: "Your AI agent has its address and token",
    agentHint: "Settings, Home server, Linked agent shows it.",
  },
  signIn: {
    question: "Link a device?",
    hint: "Read and add to your brain from your phone, tablet or laptop.",
    next: "Connect to Cloudflare",
    skip: "Skip",
    busy: "Waiting for the Cloudflare sign-in",
    open: "Open the Cloudflare sign-in page",
    finish: "Sign in to Cloudflare",
    finishHint: "Use the browser window that opened. This page goes on when you finish there.",
    reopen: "Open the sign-in page",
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
    label: "What happens when you connect to Cloudflare",
    stay: "Your notes stay on this computer",
    stayHint: "It is your home server and holds the one copy of your brain.",
    line: "Cloudflare connects your devices",
    lineHint: "What you read and add goes through its private line to your home server.",
    wait: "Adds wait when this computer is off",
    waitHint: "Cloudflare holds them until your home server is on again.",
    lock: "Only devices you link can open it",
    lockHint: "Each needs a code and your password. Delete one in Settings to stop its access.",
    free: "You need one free Cloudflare account",
    freeHint: "You sign in one time. You do not need a domain.",
  },
  prepare: {
    question: "Set up the connection",
    hint: "Nothing goes online until step 4.",
    next: "Set up the connection",
    busy: "Setting up the connection",
    done: "The connection is ready",
    doneHint: "Nothing is online yet. Next, pick an address and a password.",
  },
  address: {
    question: "Pick an address and a password",
    hint: "You open Brain at this address, with this password, on each device.",
    account: "Your workers.dev name",
    preview: (host: string) => `Your address: ${host}`,
    haveDomain: "I have my own domain",
    noDomain: "Use the free address only",
    domain: "Your address on your domain",
    password: "App password",
    again: "App password again",
    notSame: "The two passwords are not the same.",
  },
  publish: {
    question: "Put my brain online?",
    hint: (host: string) =>
      `The app goes to ${host}. Only a device that you link can open it, with your password.`,
    next: "Put my brain online",
    busy: "Putting your brain online",
    done: "Your brain is online",
    doneHint: (host: string) => `Its address is ${host}. Next, link your first device.`,
  },
  link: {
    question: "Link your first device",
    busy: "Waiting for your device",
    skip: "Link it later",
    device: "iPhone",
    seconds: 8,
  },
  door: {
    question: (name: string) => `Link your AI agent to ${name}`,
    hint: "Add a connector with these two lines in ChatGPT, Gemini, Grok or Claude. What it reads goes to its company, so it may not stay private.",
    address: "Address",
    token: "Token",
    tokenHint: "The token shows only once. Copy it now.",
    domainHint: "Your AI agent asks you to sign in with your email the first time.",
    kept: "Claude on this computer has the token",
    keptHint: "Use the same token in your AI agent.",
    newToken: "Make a new token",
    replaced: "The old token stopped. Copy this one to Claude on this computer too.",
    finish: "Finish",
  },
  notSetUp: "Not set up",
  notFinished: "Not finished",
  tryIt: "Mock: the QR step waits 8 seconds, then acts as if your device is linked.",
  online: (name: string) => `${name} is online`,
};
