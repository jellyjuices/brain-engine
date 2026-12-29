import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import { IntakeMoment } from "@/screens/intake/intake-moment.tsx";

const words = copy.setup;

export interface IntakeStopProps {
  answers: number;
  wordsKept?: boolean;
  onKeepGoing?: () => void;
  onFinish: () => void;
}

export function IntakeStop({ answers, wordsKept, onKeepGoing, onFinish }: IntakeStopProps) {
  const noneYet = wordsKept ? copy.intake.kept : words.noneYet;
  return (
    <IntakeMoment
      title={answers ? words.saved(answers) : words.noneSaved}
      line={answers ? words.enough : noneYet}
    >
      {onKeepGoing && (
        <Button variant="outlined" onClick={onKeepGoing}>
          {copy.intake.keepGoing}
        </Button>
      )}
      <Button onClick={onFinish}>{words.finish}</Button>
    </IntakeMoment>
  );
}
