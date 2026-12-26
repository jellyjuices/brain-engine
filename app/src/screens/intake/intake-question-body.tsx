import type { RefObject } from "react";
import { AddInput } from "@/components/add-input/add-input.tsx";
import type { useLiveText } from "@/components/live-input/use-live-text.ts";
import { copy } from "@/content/index.ts";
import { IntakeHeading } from "./intake-heading.tsx";
import styles from "./intake.module.css";

export function IntakeQuestionBody({
  question,
  box,
  events,
}: {
  question: string;
  box: RefObject<HTMLDivElement | null>;
  events: ReturnType<typeof useLiveText>["events"];
}) {
  return (
    <div className={styles.body}>
      <IntakeHeading text={question} />
      <div className={styles.answer}>
        <AddInput
          ref={box}
          variant="secondary"
          words={{ label: copy.intake.answer, hint: copy.intake.answerPlaceholder }}
          {...events}
        />
      </div>
    </div>
  );
}
