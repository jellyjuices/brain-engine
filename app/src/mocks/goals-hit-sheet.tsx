import { Button } from "@/components/button/button.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { useGoalsMock } from "./goals-context.ts";
import { DayStep } from "./goals-day-step.tsx";
import { KeptStep, LookBackStep, NextStep, NumberStep } from "./goals-hit-steps.tsx";
import { askWords, isCount, needsNext, readLine } from "./goals-lines.ts";
import type { Goal, Line } from "./goals-types.ts";
import { SHEET_WORDS as S } from "./goals-words.ts";
import { useLineSteps, type LineStep } from "./use-line-steps.ts";
import styles from "./goals-sheet.module.css";

function nextLabel(line: Line) {
  if (line.kind === "period") return S.whenLookBack;
  return isCount(line) && !needsNext(line) ? undefined : S.setNext;
}

export function HitSheet({ goal, line: asked }: { goal: Goal; line: Line }) {
  const { closeSheet } = useGoalsMock();
  const steps = useLineSteps(goal, asked);
  const { line, step, kept, setStep } = steps;

  if (step === "next") return <NextStep line={line} onSet={steps.setNext} />;
  if (step === "lookBack")
    return <LookBackStep name={line.name} onBack={() => setStep("ask")} onSave={steps.lookBack} />;
  if (step === "day" && line.kind === "period")
    return (
      <DayStep
        title={S.whenLookBack}
        start={kept ? undefined : line.until}
        say={S.lookBackOn}
        onPick={(until) => steps.setDay(line, until)}
      />
    );
  if (step === "number" && line.kind === "moving")
    return (
      <NumberStep
        line={line}
        onBack={() => setStep("ask")}
        onSave={(now) => steps.setNumber(line, now)}
      />
    );
  if (step === "kept")
    return (
      <KeptStep
        goal={goal}
        text={kept}
        nextLabel={nextLabel(line)}
        onNext={() => setStep(line.kind === "period" ? "day" : "next")}
        onDone={closeSheet}
      />
    );
  return <AskStep line={line} onHit={steps.hit} onStep={setStep} onClose={closeSheet} />;
}

interface AskStepProps {
  line: Line;
  onHit: () => void;
  onStep: (step: LineStep) => void;
  onClose: () => void;
}

function AskStep({ line, onHit, onStep, onClose }: AskStepProps) {
  const { title, yes } = askWords(line);
  const { now, sub } = readLine(line);
  const isPeriod = line.kind === "period";
  return (
    <>
      <SheetHead title={title} />
      <p className={styles.quiet}>{[now, sub].filter(Boolean).join(" · ")}</p>
      <SheetActions>
        {line.kind === "moving" && (
          <Button variant="outlined" onClick={() => onStep("number")}>
            {S.changeNow}
          </Button>
        )}
        <Button variant="outlined" onClick={isPeriod ? () => onStep("day") : onClose}>
          {isPeriod ? S.moveLookBack : S.notYet}
        </Button>
        <Button onClick={isPeriod ? () => onStep("lookBack") : onHit}>{yes}</Button>
      </SheetActions>
    </>
  );
}
