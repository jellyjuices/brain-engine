import { CheckIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { AreaSwatch } from "@/components/area-swatch/area-swatch.tsx";
import { Button } from "@/components/button/button.tsx";
import { Chip } from "@/components/chip/chip.tsx";
import { Chips } from "@/components/chip/chips.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { dayLabel, TODAY } from "./goals-dates.ts";
import { isCount, nextGuess, nextLine } from "./goals-lines.ts";
import type { Goal, Line, MovingLine } from "./goals-types.ts";
import { SHEET_WORDS as S } from "./goals-words.ts";
import styles from "./goals-sheet.module.css";

export interface KeptStepProps {
  goal: Goal;
  text: string;
  nextLabel?: string;
  onNext: () => void;
  onDone: () => void;
}

export function KeptStep({ goal, text, nextLabel, onNext, onDone }: KeptStepProps) {
  return (
    <>
      <div className={styles.kept}>
        <span className={styles.badge} aria-hidden>
          <AreaSwatch
            areas={goal.areas.length ? goal.areas : ["general"]}
            shape="toast-success"
            size="lg"
          />
          <Icon icon={CheckIcon} />
        </span>
        <h2 className={styles.keptText}>{text}</h2>
        <p className={styles.quiet}>
          {dayLabel(TODAY)} · {goal.title}
        </p>
        {goal.why && <p className={styles.why}>{goal.why}</p>}
      </div>
      <SheetActions>
        {nextLabel && (
          <Button variant="outlined" onClick={onNext}>
            {nextLabel}
          </Button>
        )}
        <Button onClick={onDone}>{S.finish}</Button>
      </SheetActions>
    </>
  );
}

function firstLabel(line: Line) {
  if (line.kind === "step") return S.weight;
  if (isCount(line)) return S.total;
  return line.kind === "moving" ? S.number : S.words;
}

export function NextStep({ line, onSet }: { line: Line; onSet: (line: Line) => void }) {
  const [first, setFirst] = useState(nextGuess(line)[0]);
  const [second, setSecond] = useState(nextGuess(line)[1]);
  const next = nextLine(line, first, second);
  const isOnce = line.kind === "see" || line.kind === "act";
  return (
    <>
      <SheetHead title={isOnce ? S.setNext : S.nextTitle(line.name)} />
      <div className={styles.fields}>
        <TextField label={firstLabel(line)} value={first} onChange={setFirst} />
        {line.kind === "step" && <TextField label={S.reps} value={second} onChange={setSecond} />}
      </div>
      <SheetActions>
        <Button disabled={!next} onClick={() => next && onSet(next)}>
          {S.setNext}
        </Button>
      </SheetActions>
    </>
  );
}

export interface NumberStepProps {
  line: MovingLine;
  onBack: () => void;
  onSave: (now: number) => void;
}

export function NumberStep({ line, onBack, onSave }: NumberStepProps) {
  const [value, setValue] = useState(String(line.now));
  return (
    <>
      <SheetHead title={S.nowIs(line.name)} onBack={onBack} />
      <TextField label={`${S.nowNumber} (${line.unit})`} value={value} onChange={setValue} />
      <SheetActions>
        <Button disabled={!(Number(value) > 0)} onClick={() => onSave(Number(value))}>
          {S.save}
        </Button>
      </SheetActions>
    </>
  );
}

export interface LookBackStepProps {
  name: string;
  onBack: () => void;
  onSave: (words: string) => void;
}

export function LookBackStep({ name, onBack, onSave }: LookBackStepProps) {
  const [feel, setFeel] = useState("");
  const [words, setWords] = useState("");
  return (
    <>
      <SheetHead title={S.lookBackTitle(name)} onBack={onBack} />
      <Chips>
        {S.feels.map((label) => (
          <Chip
            key={label}
            label={label}
            variant={feel === label ? "accent" : "tag"}
            icon={feel === label ? CheckIcon : undefined}
            onClick={() => setFeel(label)}
          />
        ))}
      </Chips>
      <TextField label={S.lookBackWords} multiline value={words} onChange={setWords} />
      <SheetActions>
        <Button
          disabled={!feel}
          onClick={() => onSave([feel, words.trim()].filter(Boolean).join(". "))}
        >
          {S.save}
        </Button>
      </SheetActions>
    </>
  );
}
