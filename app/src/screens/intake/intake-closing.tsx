import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import { IntakeMoment } from "./intake-moment.tsx";

function closingTitle(saved: number, wordsKept: boolean) {
  if (saved > 0) return copy.intake.saved(saved);
  return wordsKept ? copy.intake.onlyKept : copy.intake.noneSaved;
}

function startsLabel(phase: string | undefined) {
  return phase ? copy.intake.startsHereAt(phase) : copy.intake.startsHere;
}

export function IntakeClosing({
  saved,
  wordsKept,
  startsAt,
  onKeepGoing,
  onClose,
}: {
  saved: number;
  wordsKept: boolean;
  startsAt?: { phase?: string; question: string };
  onKeepGoing?: () => void;
  onClose: () => void;
}) {
  return (
    <IntakeMoment
      title={closingTitle(saved, wordsKept)}
      line={wordsKept ? copy.intake.kept : undefined}
      again={startsAt && { label: startsLabel(startsAt.phase), question: startsAt.question }}
    >
      {onKeepGoing && (
        <Button variant="outlined" onClick={onKeepGoing}>
          {copy.intake.keepGoing}
        </Button>
      )}
      <Button onClick={onClose}>{copy.intake.close}</Button>
    </IntakeMoment>
  );
}
