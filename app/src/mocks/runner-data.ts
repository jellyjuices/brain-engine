import type { Scenario } from "./setup-frame.tsx";

export type RunnerScenario =
  "found" | "looking" | "none" | "noModels" | "tokenError" | "stopped" | "settings";

export const RUNNER_SCENARIOS: Scenario<RunnerScenario>[] = [
  { value: "found", label: "Model server found" },
  { value: "looking", label: "Looking for a model (stays)" },
  { value: "none", label: "No model server found" },
  { value: "noModels", label: "Model server with no models" },
  { value: "tokenError", label: "Token not made" },
  { value: "stopped", label: "Home server does not answer" },
  { value: "settings", label: "In Settings" },
];

export type Runner = "model" | "claude";

export const RUNNER_QUESTION = "Who runs your intake?";
export const RUNNER_HINT = "The intake asks you questions and saves your answers to your brain.";
export const MODEL_SERVER = "Ollama";
export const MODELS = ["qwen3.6:35b-mlx", "qwen3.5:9b-mlx"];
export const LOCAL_ADDRESS = "http://127.0.0.1:4817/mcp";
export const START_LINE = "Start my brain intake";
export const TOKENS = ["sample-token-2b8e4d", "sample-token-9c1f6a"];

export const RUNNERS: { id: Runner; title: string; sub: string }[] = [
  {
    id: "model",
    title: "A model on your home server",
    sub: "You answer here in the app. Your answers stay on your home server.",
  },
  {
    id: "claude",
    title: "Claude",
    sub: "You answer in Claude's desktop app on this home server.",
  },
];

export function runnerTitle(id: Runner): string {
  return RUNNERS.find((runner) => runner.id === id)!.title;
}
