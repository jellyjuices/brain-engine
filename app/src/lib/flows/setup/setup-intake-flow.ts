import { readDraft, storeDraft } from "@/lib/storage/drafts.ts";
import type { IntakeTrack } from "@/lib/sync/intake.ts";
import type { Loaded } from "@/lib/sync/loaded.ts";
import { fetchPrivacy } from "@/lib/sync/privacy-api.ts";
import { fetchSetup, type SetupRead } from "@/lib/sync/setup-api.ts";

const KEPT = "setup:intake";
const NOT_STARTED: SetupIntake = { saved: [] };

export interface SetupIntake {
  track?: IntakeTrack;
  goesOn?: boolean;
  saved: string[];
}

export interface SetupStart {
  read: SetupRead;
  intake: SetupIntake;
  aiOff: boolean;
}

const listeners = new Set<() => void>();
let now = NOT_STARTED;

export async function loadSetup(): Promise<Loaded<SetupStart>> {
  const [read, privacy, kept] = await Promise.all([
    fetchSetup(),
    fetchPrivacy(),
    readDraft<SetupIntake>(KEPT),
  ]);
  if (read.kind !== "ready") return read;
  const aiOff = privacy.kind === "ready" && !privacy.data.ai;
  return { kind: "ready", data: { read: read.data, intake: kept ?? NOT_STARTED, aiOff } };
}

export function openSetupIntake(kept: SetupIntake) {
  now = kept;
}

export function setupIntakeSnapshot(): SetupIntake {
  return now;
}

export function subscribeSetupIntake(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function changeSetupIntake(next: Partial<SetupIntake>) {
  now = { ...now, ...next };
  void storeDraft(KEPT, now);
  listeners.forEach((fn) => fn());
}

export function markSetupAnswer(question: string, isSaved: boolean) {
  const others = now.saved.filter((saved) => saved !== question);
  changeSetupIntake({ saved: isSaved ? [...others, question] : others });
}
