import type { HomeSceneProps } from "@/components/illustration/home-scene.tsx";
import type { OnlineScene } from "./go-online-data.ts";
import type { OnlinePlace } from "./go-online-place.ts";
import { FIRST_ANSWERS } from "./go-online-place.ts";
import { MODELS, type Runner, type RunnerScene } from "./intake-runner-data.ts";

export type OnboardingScene = "works" | "noModel" | "stopped" | "cloudflare" | "back";

export const ONBOARDING_SCENES: { value: OnboardingScene; label: string }[] = [
  { value: "works", label: "All works" },
  { value: "noModel", label: "No local model" },
  { value: "stopped", label: "Model does not answer" },
  { value: "cloudflare", label: "A Cloudflare step fails" },
  { value: "back", label: "Come back later" },
];

export const AGENT_SCENES: Record<OnboardingScene, RunnerScene> = {
  works: "found",
  noModel: "none",
  stopped: "stopped",
  cloudflare: "found",
  back: "found",
};

export const DEVICE_SCENES: Record<OnboardingScene, OnlineScene> = {
  works: "intake",
  noModel: "intake",
  stopped: "intake",
  cloudflare: "prepare",
  back: "intake",
};

export type Chapter = "agent" | "intake" | "devices";

export const CHAPTERS: Chapter[] = ["agent", "intake", "devices"];

export interface Progress {
  agent: Runner | null;
  answers: number;
  host: string | null;
  device: string | null;
  place?: OnlinePlace;
}

const NOTHING: Progress = { agent: null, answers: 0, host: null, device: null };

export function progressAt(scene: OnboardingScene): Progress {
  if (scene !== "back") return NOTHING;
  return {
    ...NOTHING,
    agent: MODELS[0]!,
    answers: 3,
    place: { step: 2, answers: FIRST_ANSWERS },
  };
}

export function isDone(chapter: Chapter, { agent, answers, host }: Progress): boolean {
  if (chapter === "agent") return !!agent && (agent.kind !== "other" || !!host);
  return chapter === "intake" ? answers > 0 : !!host;
}

export function homeLook(progress: Progress, change?: HomeSceneProps): HomeSceneProps {
  const { agent, answers, host } = progress;
  return {
    mood: "happy",
    lamp: agent
      ? {
          state: isDone("agent", progress) ? "on" : "off",
          place: agent.kind === "local" ? "inside" : "outside",
        }
      : undefined,
    visitor: answers > 0,
    devices: !!host,
    ...change,
  };
}
