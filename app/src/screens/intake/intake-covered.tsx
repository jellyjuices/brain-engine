import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import type { IntakeTrack } from "@/lib/sync/intake.ts";
import { IntakeMoment } from "./intake-moment.tsx";

export function IntakeCovered({
  track,
  hasOther,
  onStartOther,
}: {
  track: IntakeTrack;
  hasOther: boolean;
  onStartOther: () => void;
}) {
  if (!hasOther)
    return <IntakeMoment title={copy.intake.coveredBoth} line={copy.intake.answersSaved} />;
  return (
    <IntakeMoment title={copy.intake.covered[track]} line={copy.intake.otherTrack[track]}>
      <Button onClick={onStartOther}>{copy.intake.startOther[track]}</Button>
    </IntakeMoment>
  );
}
