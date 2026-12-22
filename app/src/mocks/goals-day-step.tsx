import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { Calendar } from "@/components/calendar/calendar.tsx";
import { Chip } from "@/components/chip/chip.tsx";
import { Chips } from "@/components/chip/chips.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { dayLabel, monthsAhead, TODAY } from "./goals-dates.ts";
import { SHEET_WORDS as S } from "./goals-words.ts";

export interface DayStepProps {
  title: string;
  start?: string;
  say: (day: string) => string;
  onPick: (day: string) => void;
  onBack?: () => void;
}

export function DayStep({ title, start, say, onPick, onBack }: DayStepProps) {
  const [day, setDay] = useState(start);
  return (
    <>
      <SheetHead title={title} onBack={onBack} />
      <Chips>
        {S.months.map(({ label, count }) => (
          <Chip
            key={label}
            label={label}
            variant={day === monthsAhead(count) ? "accent" : "tag"}
            onClick={() => setDay(monthsAhead(count))}
          />
        ))}
      </Chips>
      <Calendar key={day} today={TODAY} min={TODAY} value={day} onPick={setDay} />
      <SheetActions>
        <Button disabled={!day} onClick={() => day && onPick(day)}>
          {day ? say(dayLabel(day)) : S.pickDay}
        </Button>
      </SheetActions>
    </>
  );
}
