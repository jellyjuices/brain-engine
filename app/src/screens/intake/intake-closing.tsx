import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import { IntakeMoment } from "./intake-moment.tsx";

function closingTitle(saved: number, wordsKept: boolean) {
  if (saved > 0) return copy.intake.saved(saved);
  return wordsKept ? copy.intake.onlyKept : copy.intake.noneSaved;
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
  startsAt?: string;
  onKeepGoing?: () => void;
  onClose: () => void;
}) {
  return (
    <IntakeMoment
      title={closingTitle(saved, wordsKept)}
      line={wordsKept ? copy.intake.kept : undefined}
      again={startsAt ? { label: copy.intake.startsHere, question: startsAt } : undefined}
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
