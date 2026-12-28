import type { IntakeNext, IntakePhase, IntakeQuestion, IntakeTrack } from "@/lib/sync/intake.ts";

export interface IntakeSpot {
  at: number;
  phase: IntakePhase;
  question: IntakeQuestion;
}

const FIRST_PHASE_AFTER_BOTH = "story";

export function otherTrack(track: IntakeTrack): IntakeTrack {
  return track === "work" ? "self" : "work";
}

export function trackAtOpen({ track, tracks }: IntakeNext): IntakeTrack {
  const goesOn = tracks?.self.some((phase) => phase.key === FIRST_PHASE_AFTER_BOTH);
  return goesOn ? "self" : (track ?? "self");
}

export function findSpot(
  phases: IntakePhase[],
  waits: (question: string) => boolean = () => true,
): IntakeSpot | undefined {
  for (const [at, phase] of phases.entries()) {
    const question = phase.questions.find((q) => waits(q.question));
    if (question) return { at, phase, question };
  }
  return undefined;
}
