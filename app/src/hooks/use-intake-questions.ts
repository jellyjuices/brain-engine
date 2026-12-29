import { useState } from "react";
import { startIntakeTrack } from "@/lib/flows/intake/intake-flow.ts";
import { findSpot, otherTrack, trackAtOpen } from "@/lib/flows/intake/intake-phases.ts";
import type { IntakeNext, IntakeTrack } from "@/lib/sync/intake.ts";
import { useIntakeNext } from "./use-intake-next.ts";

export type Passed = "saved" | "skipped" | "waiting";

const NOTHING: IntakeNext = { threads: [] };

export interface IntakeStart {
  track?: IntakeTrack;
  saved: string[];
}

function savedBefore(questions: string[]): Record<string, Passed> {
  return Object.fromEntries(questions.map((question) => [question, "saved"]));
}

export function useIntakeQuestions(start: IntakeStart = { saved: [] }) {
  const { result, retry } = useIntakeNext();
  const [passedHere, setPassed] = useState<Record<string, Passed>>({});
  const passed = { ...savedBefore(start.saved), ...passedHere };
  const [started, setStarted] = useState(start.track);

  const next = result?.kind === "ready" ? result.next : NOTHING;
  const { tracks } = next;
  const track = started ?? trackAtOpen(next);
  const other = otherTrack(track);
  const phases = tracks?.[track] ?? [{ key: "", name: "", questions: next.threads }];
  const otherPhases = tracks?.[other] ?? [];
  const states = Object.values(passed);
  const moves = states.length;

  function isNew(question: string) {
    return !passed[question];
  }

  function comesBack(question: string) {
    return (passed[question] ?? "waiting") === "waiting";
  }

  const spot = findSpot(phases, isNew);
  const phaseAt = spot?.at ?? phases.length;

  return {
    result,
    retry,
    current: spot?.question,
    progress: tracks && { phase: spot?.phase.name, at: phaseAt, total: phases.length },
    covered: tracks && !spot ? { track, hasOther: !!findSpot(otherPhases, isNew) } : undefined,
    light: tracks ? phaseAt / phases.length : moves / (next.threads.length || 1),
    turn: moves + (started ? 1 : 0),
    startsAt: findSpot([...phases, ...otherPhases], comesBack),
    hasWaiting: states.includes("waiting"),
    saved: states.filter((state) => state === "saved").length,
    moves,
    pass(question: string, state: Passed) {
      setPassed((old) => ({ ...old, [question]: state }));
    },
    startOther() {
      setStarted(other);
      void startIntakeTrack(other);
    },
  };
}
