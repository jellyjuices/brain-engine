export type OnlineScene =
  "intake" | "settings" | "claude" | "signIn" | "prepare" | "publish" | "offline";

export const ONLINE_SCENES: { value: OnlineScene; label: string }[] = [
  { value: "intake", label: "After the intake" },
  { value: "settings", label: "In Settings" },
  { value: "claude", label: "Claude has the token" },
  { value: "signIn", label: "Sign-in fails" },
  { value: "prepare", label: "A step fails" },
  { value: "publish", label: "Put online fails" },
  { value: "offline", label: "No network" },
];

export interface RunItem {
  title: string;
  failure: string;
}

export const PREPARE: RunItem[] = [
  {
    title: "Make a private line to this computer",
    failure: "Cloudflare did not answer.",
  },
  {
    title: "Connect the line to your brain",
    failure: "Cloudflare did not make the connection.",
  },
  {
    title: "Make an Inbox for adds while this computer is off",
    failure: "Cloudflare did not make the Inbox.",
  },
  { title: "Set the keys", failure: "Cloudflare did not save the keys." },
];

export const PUBLISH: RunItem[] = [
  { title: "Build the app", failure: "The app did not build." },
  { title: "Send the app to Cloudflare", failure: "Cloudflare did not take the app." },
  { title: "Save the address on this computer", failure: "The address did not save." },
  { title: "Keep the private line open", failure: "The private line did not start." },
];

export const FAIL_AT: Partial<Record<OnlineScene, { prepare?: number; publish?: number }>> = {
  prepare: { prepare: 1 },
  publish: { publish: 1 },
};

export const ONLINE_WORDS = {
  label: "G1 · Use it on your phone, on the home server",
  title: "Use it on your phone",
  stepOf: (n: number, count: number) => `Step ${n} of ${count}`,
  next: "Next",
  signIn: {
    question: "Use it on your phone?",
    hint: "Your notes stay on this computer. Your other devices reach them through a free Cloudflare account.",
    next: "Sign in to Cloudflare",
    skip: "Not now",
    skipped: "Skipped. You can do this in Settings.",
    waiting: "Sign in in the browser window that opened",
    failed: "The Cloudflare sign-in did not finish. Try again.",
    offline: "You're offline. Connect to sign in to Cloudflare.",
  },
  prepare: {
    question: "Get your brain ready",
    hint: "This takes about a minute. Nothing is online yet.",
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
    hint: (host: string) => `The app goes to ${host}. Only a paired device can open it.`,
    next: "Put my brain online",
    done: "Your brain is online",
  },
  pair: { question: "Pair your phone" },
  door: {
    question: (name: string) => `Add ${name} to your AI app`,
    hint: "Your AI app can then add to your brain and run your intake.",
    address: "Address",
    token: "Token",
    tokenHint: "The token shows only once. Copy it now.",
    domainHint: "Your AI app asks you to sign in with your email the first time.",
    kept: "Claude on this computer has the token",
    keptHint: "Use the same token in your AI app.",
    newToken: "Make a new token",
    replaced: "The old token stopped. Copy this one to Claude on this computer too.",
    finish: "Finish",
  },
  working: "In progress",
  failed: "Did not finish",
  tryAgain: "Try again",
  tryAgainHint: "The done steps stay done.",
  notSetUp: "Not set up",
  onAt: (host: string) => `On at ${host}`,
  online: (name: string) => `${name} is online`,
};
