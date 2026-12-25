import type { Mood } from "@/components/illustration/brain-character.tsx";
import type { Pose } from "./pairing-drawing.tsx";
import type { PairingPageProps } from "./pairing-page.tsx";
import type { LinkScene } from "./pairing-words.ts";
import type { CodeState } from "./use-pairing-code.ts";

export type Step = "guide" | "notice" | "welcome" | "code" | "name" | "done";

export interface Look {
  pose: Pose;
  mood: Mood;
}

export const FIRST_STEP: Record<LinkScene, Step> = {
  fresh: "welcome",
  qr: "welcome",
  safari: "guide",
  deleted: "notice",
  waiting: "notice",
  offline: "code",
  tooMany: "code",
  ended: "code",
  keyboard: "code",
};

export const STEP_LOOKS: Record<Step, Look & { size: PairingPageProps["size"] }> = {
  guide: { size: "guide", pose: "near", mood: "hope" },
  notice: { size: "form", pose: "apart", mood: "sad" },
  welcome: { size: "welcome", pose: "apart", mood: "hope" },
  code: { size: "form", pose: "near", mood: "hope" },
  name: { size: "form", pose: "close", mood: "hope" },
  done: { size: "done", pose: "joined", mood: "happy" },
};

const REFUSED: Look = { pose: "apart", mood: "sad" };

export const CODE_LOOKS: Record<CodeState, Look | undefined> = {
  typing: undefined,
  checking: { pose: "close", mood: "hope" },
  wrong: REFUSED,
  ended: REFUSED,
  offline: REFUSED,
  tooMany: REFUSED,
};

export function stepBefore(step: Step, first: Step): Step | null {
  if (step === "code") return first === "notice" ? "notice" : "welcome";
  return step === "welcome" && first === "guide" ? "guide" : null;
}
