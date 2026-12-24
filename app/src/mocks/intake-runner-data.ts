export type RunnerScene = "found" | "none" | "stopped" | "settings";

export const RUNNER_SCENES: { value: RunnerScene; label: string }[] = [
  { value: "found", label: "Model found" },
  { value: "none", label: "None found" },
  { value: "stopped", label: "Model does not answer" },
  { value: "settings", label: "In Settings" },
];

export interface Runner {
  id: string;
  name: string;
  from: string;
}

export const MODELS: Runner[] = [
  { id: "large", name: "qwen3.6:35b-mlx", from: "Ollama" },
  { id: "small", name: "qwen3.5:9b-mlx", from: "Ollama" },
];

export const CLAUDE: Runner = {
  id: "claude",
  name: "Claude",
  from: "In Claude's desktop app on this computer",
};

export const RUNNER_WORDS = {
  label: "H1 · Who runs your intake, on the home server",
  title: "Intake",
  question: "Who runs your intake?",
  hint: "It asks you questions and saves your answers. You can change this in Settings.",
  models: "A model on this computer",
  apps: "Your AI app",
  looking: "Looking for a model",
  none: "No model found",
  noneHint: "Start Ollama, LM Studio or llama.cpp, then look again.",
  lookAgain: "Look again",
  example: "See an example setup",
  exampleTitle: "Example setup",
  exampleBody:
    "Install Ollama on this computer, get one model, then tap Look again. The real app links the full guide here.",
  confirm: (name: string) => `Use ${name}`,
  pick: "Pick one",
  stopped: (runner: Runner) =>
    `${runner.name} did not answer. Check that ${runner.from} is on, then try again.`,
  claudeQuestion: "Connect Claude",
  claudeHint: "In Claude's desktop app, add a connector. Paste the address and the token.",
  address: "Address",
  token: "Token",
  tokenHint: "The token shows only once. Copy it now.",
  start: "Then paste this in a new chat",
  startLabel: "First message",
  startLine: "Start my intake",
  finish: "Finish",
  opensTitle: "Your intake starts here",
  opensModel: (name: string) => `${name} asks the first question in the app.`,
  opensClaude: "Claude asks the first question in your chat.",
  after: "Mock: after the first intake",
  saved: (name: string) => `${name} runs your intake`,
};
