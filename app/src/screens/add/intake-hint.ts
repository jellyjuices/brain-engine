import { findSpot, otherTrack, trackAtOpen } from "@/lib/flows/intake/intake-phases.ts";
import type { IntakeResult } from "@/lib/sync/intake.ts";
import { copy } from "@/content/index.ts";

export function intakeHint(result: IntakeResult | null): string {
  if (result?.kind !== "ready" || !result.next.tracks) return copy.add.intakeHint;
  const { tracks } = result.next;
  const track = trackAtOpen(result.next);
  const spot = findSpot(tracks[track]) ?? findSpot(tracks[otherTrack(track)]);
  return spot ? copy.intake.startsAt(spot.phase.name) : copy.intake.coveredBoth;
}
