import { BRAIN } from "./pairing-data.ts";

export type RunnerScene = "found" | "none" | "stopped" | "settings";

export const RUNNER_SCENES: { value: RunnerScene; label: string }[] = [
  { value: "found", label: "Model found" },
  { value: "none", label: "No local model" },
  { value: "stopped", label: "Model does not answer" },
  { value: "settings", label: "In Settings" },
];

export interface Runner {
  kind: "local" | "claude" | "other";
  name: string;
  from: string;
}

export const MODELS: Runner[] = [
  { kind: "local", name: "qwen3.6:35b-mlx", from: "Ollama" },
  { kind: "local", name: "qwen3.5:9b-mlx", from: "Ollama" },
];

export const CLAUDE: Runner = {
  kind: "claude",
  name: "Claude",
  from: "The Claude desktop app on your home server",
};

export const OTHER: Runner = {
  kind: "other",
  name: "Your AI app",
  from: "Waits until your brain is online",
};

const AGENT_PLACE = "Settings, Home server, Linked agent";
const AI_APPS = "Claude, ChatGPT, Gemini or Grok";

export const RUNNER_WORDS = {
  label: "H1 · Linked agent, on the home server",
  title: "Linked agent",
  intro: "Link an agent",
  introText: "An agent is an AI that works on your notes.",
  introPoints: "What an agent does",
  introAsks: "Asks your intake questions",
  introReads: "Reads your journal for to-dos and notes",
  introApprove: "Waits for you to approve what it adds",
  introLater: `${BRAIN.name} works without an agent. To link one later, open ${AGENT_PLACE}.`,

  looking: "Searching for a model",
  question: "Pick an agent",
  models: "On your home server",
  private: "Private, on your home server",
  online: "Online, may not stay private",
  useApp: "Use an AI app",
  useAppHint: AI_APPS,
  confirm: (name: string) => `Link ${name}`,
  checking: (name: string) => `Waiting for ${name}`,

  none: "No local model",
  noneHint: "Pick another way to link an agent.",
  ways: "Other ways to link an agent",
  appHint: `${AI_APPS}. What it reads may not stay private.`,
  local: "Set up a local model",
  localHint: "It is private, and it needs 11 GB of memory or more.",

  stopped: "The model did not answer",
  stoppedWhat: ({ name, from }: Runner) => `${name} in ${from} sent no answer.`,
  stoppedSafe: "Your notes are safe, and no agent is linked yet.",
  stoppedNext: ({ from }: Runner) => `Open ${from}, start the model, then check again.`,
  checkAgain: "Check again",
  otherModel: "Pick another model",

  agents: "Pick an AI app",
  agentsHint: "What it reads goes to its company and may not stay private.",
  claude: "Claude",
  claudeHint: "Links now, through its desktop app",
  other: "ChatGPT, Gemini, Grok or another app",
  otherHint: "Links later, because your brain must be online first",
  otherHintOnline: "Links now, with an address and a token",

  claudeQuestion: "Link Claude",
  claudeSteps: "Open this file in the Claude desktop app, then paste both lines there.",
  claudeFile: "File for Claude",
  claudeFileName: "brain.mcpb",
  claudeDownload: "Download",
  claudeDownloaded: "Downloaded",
  claudeNext: "Check the link",
  claudeBusy: "Waiting for Claude",

  setUp: "Set up a local model",
  setUpHint: "What it reads stays on your home server.",
  setUpSteps: {
    install: { title: "Install a model app", sub: "Ollama, LM Studio or llama.cpp" },
    download: {
      title: "Download one model",
      sub: "Qwen3.5 9B uses 11 GB of memory. Qwen3.6 35B needs 32 GB.",
    },
    start: { title: "Start the model" },
  },
  setUpNext: "Search for the model",

  linked: (name: string) => `${name} is linked`,
  facts: "Good to know",
  stays: "What it reads stays on your home server",
  toAnthropic: "What it reads goes to Anthropic",
  toCompany: "What it reads goes to its company",
  notPrivate: "It may not stay private there.",
  chatOnly: "It works only in a chat that you start",
  waits: "Your AI app links later",
  waitsText: "It needs your brain online first.",
  waitsOnline: "Link a device puts your brain online",
  waitsToken: "You then get the address and token for your AI app",
  otherBusy: "Waiting for your AI app",
  change: `To change the agent, open ${AGENT_PLACE}.`,
  notSetUp: "Not set up",
};
