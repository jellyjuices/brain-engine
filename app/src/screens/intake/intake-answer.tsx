import styles from "./intake.module.css";
import { TextArea } from "@/components/field/text-area.tsx";
import { Button } from "@/components/button/button.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { copy } from "@/content/index.ts";

export function IntakeAnswer({
  answer,
  doing,
  nextBusyLabel = copy.intake.shortening,
  onChange,
  onLater,
  onNext,
}: {
  answer: string;
  doing: "later" | "next" | null;
  nextBusyLabel?: string;
  onChange: (answer: string) => void;
  onLater: () => void;
  onNext: () => void;
}) {
  return (
    <div className={styles.intakeStep}>
      <TextArea
        placeholder={copy.intake.answerPlaceholder}
        aria-label={copy.intake.answer}
        autoCapitalize="sentences"
        value={answer}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className={styles.intakeActions}>
        <SheetActions>
          <Button
            variant="outlined"
            busy={doing === "later"}
            disabled={doing !== null}
            onClick={onLater}
          >
            {copy.intake.later}
          </Button>
          <Button
            busy={doing === "next"}
            disabled={!answer.trim() || doing !== null}
            onClick={onNext}
          >
            {doing === "next" ? nextBusyLabel : copy.intake.next}
          </Button>
        </SheetActions>
      </div>
    </div>
  );
}
