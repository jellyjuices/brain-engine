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
  from: "The Claude desktop app on this computer",
};

export const OTHER: Runner = {
  kind: "other",
  name: "Your AI agent",
  from: "Waits until your brain is online",
};

export const AGENT_PLACE = "Settings, Home server, Linked agent";

export const RUNNER_WORDS = {
  label: "H1 · Who processes your brain, on the home server",
  title: "Linked agent",
  skip: "Skip",
  intro: "Link an agent",
  introText: `An agent asks your intake questions and finds to-dos and notes in what you write. ${BRAIN.name} works without one too.`,
  introNext: "Choose an agent",
  introLater: `If you skip this, open ${AGENT_PLACE} to do it later.`,

  looking: "Looking for a local model",
  question: "Choose who processes your brain",
  found: `${BRAIN.name} found these models on this computer. A local model is private, because what it reads stays here.`,
  models: "On this computer",
  apps: "Online",
  useApp: "Use an AI agent instead",
  useAppHint: "Claude, ChatGPT, Gemini or Grok. What it reads may not stay private.",
  confirm: (name: string) => `Link ${name}`,
  checking: (name: string) => `Waiting for ${name}`,

  none: "This computer has no local model",
  noneHint:
    "A local model is optional. An AI agent that you already use can process your brain too.",
  ways: "Two ways to go on",
  app: "Use an AI agent you already have",
  appHint: "Claude, ChatGPT, Gemini or Grok. What it reads may not stay private.",
  local: "Set up a local model",
  localHint: "It is private, but it needs a strong computer.",

  stopped: (name: string) => `${name} did not answer`,
  stoppedWhat: ({ from }: Runner) => `${from} is on this computer, but the model sent no answer.`,
  stoppedSafe: "Your notes are safe on your home server. No agent is linked yet.",
  stoppedNext: ({ from }: Runner) =>
    `Open ${from} and check that the model runs, then check it again. You can also use another agent.`,
  checkAgain: "Check it again",
  otherModel: "Choose another model",

  agents: "Choose your AI agent",
  agentsHint:
    "What an AI agent reads goes to the company that makes it, so it may not stay private. Your notes stay on this computer.",
  claude: "Claude",
  claudeHint: "Links now, through its desktop app on this computer",
  other: "ChatGPT, Gemini, Grok or another agent",
  otherHint: "Links at the end, when your brain is online",

  claudeQuestion: "Link Claude",
  claudeSteps: "In the Claude desktop app, add a connector and paste these two lines.",
  address: "Address",
  token: "Token",
  tokenHint: "The token shows only once. Copy it now.",
  claudeNext: "Check the link",
  claudeBusy: "Waiting for Claude",

  setUp: "Set up a local model",
  setUpHint: "Everything that a local model reads stays on this computer.",
  setUpSteps: [
    {
      title: "Install Ollama, LM Studio or llama.cpp",
      sub: "Each one runs models on your own computer.",
    },
    {
      title: "Get one model",
      sub: "Qwen3.6 35B needs 32 GB of memory. Qwen3.5 9B uses 11 GB.",
    },
    { title: "Start the model", sub: `${BRAIN.name} then finds it on this computer.` },
  ],
  setUpNext: "Look for the model",

  linked: (name: string) => `${name} is linked`,
  localDone:
    "It asks your intake questions and reads your journal. You approve each to-do and note it finds.",
  claudeDone: "Claude runs your intake and reads your journal, only in a chat that you start.",
  otherDone: "Your brain goes online first",
  otherDoneText:
    "ChatGPT, Gemini and Grok cannot reach a brain that is only on this computer. The last step, Link a device, puts it online and shows the address and token for your agent.",
  otherBusy: "Waiting for your AI agent",
  otherLinked:
    "Your AI agent runs your intake and reads your journal, only in a chat that you start.",
  facts: "What is true now",
  private: "Private",
  privateHint: "What it reads stays on this computer.",
  notPrivateOther: "What it reads goes to its company",
  notPrivate: "What Claude reads goes to Anthropic",
  notPrivateHint: "It may not stay private there.",
  change: "To change the agent",
  changeHint: `Open ${AGENT_PLACE}.`,
  notSetUp: "Not set up",
};
