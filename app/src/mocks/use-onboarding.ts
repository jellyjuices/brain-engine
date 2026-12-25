import { useCallback, useState } from "react";
import type { StepperStep } from "@/components/stepper/stepper.tsx";
import {
  CHAPTERS,
  isDone,
  progressAt,
  type Chapter,
  type OnboardingScene,
  type Progress,
} from "./onboarding-data.ts";
import { ONBOARDING_WORDS } from "./onboarding-words.ts";

export type Place = "welcome" | Chapter | "end" | "opened";

const ORDER: Place[] = ["welcome", ...CHAPTERS, "end", "opened"];

export function useOnboarding(scene: OnboardingScene) {
  const first: Place = scene === "back" ? "devices" : "welcome";
  const [place, setPlace] = useState<Place>(first);
  const [furthest, setFurthest] = useState(ORDER.indexOf(first));
  const [progress, setProgress] = useState(() => progressAt(scene));

  const save = useCallback(
    (change: Partial<Progress>) => setProgress((now) => ({ ...now, ...change })),
    [],
  );

  function open(next: Place) {
    setPlace(next);
    setFurthest(Math.max(furthest, ORDER.indexOf(next)));
  }

  function next() {
    const end = ORDER.indexOf("end");
    open(furthest >= end ? "end" : ORDER[ORDER.indexOf(place) + 1]!);
  }

  function stepOf(chapter: Chapter): StepperStep {
    const title = ONBOARDING_WORDS.chapters[chapter];
    if (isDone(chapter, progress)) return { title, state: "done" };
    if (chapter === place) return { title, state: "current" };
    return { title, state: ORDER.indexOf(chapter) < furthest ? "later" : "waiting" };
  }

  const steps: StepperStep[] = [
    { title: ONBOARDING_WORDS.brain, state: "done" },
    ...CHAPTERS.map(stepOf),
  ];

  return { place, progress, steps, save, open, next };
}
