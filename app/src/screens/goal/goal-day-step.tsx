import { useState } from "react";
import { isDay } from "@shared/todos/index.ts";
import { Button } from "@/components/button/button.tsx";
import { Calendar } from "@/components/calendar/calendar.tsx";
import { Chip } from "@/components/chip/chip.tsx";
import { Chips } from "@/components/chip/chips.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";
import { monthsAhead } from "@/lib/notes/goal-options.ts";
import { goalDay } from "@/lib/notes/goal-page.ts";
import { todayIso } from "@/lib/notes/model.ts";

interface GoalDayStepProps {
  title: string;
  start?: string;
  min: string;
  buttonLabel: (day: string) => string;
  onPick: (day: string) => void;
  onBack?: () => void;
}

export function GoalDayStep({ title, start, min, buttonLabel, onPick, onBack }: GoalDayStepProps) {
  const [day, setDay] = useState(isDay(start) && start >= min ? start : undefined);
  const [jumpedTo, setJumpedTo] = useState(day);
  const words = copy.goals.options;

  function jump(ahead: string) {
    setDay(ahead);
    setJumpedTo(ahead);
  }

  return (
    <>
      <SheetHead title={title} onBack={onBack} />
      <Chips>
        {words.months.map(({ label, count }) => {
          const ahead = monthsAhead(count);
          return (
            <Chip
              key={label}
              label={label}
              variant={day === ahead ? "accent" : "tag"}
              pressed={day === ahead}
              onClick={() => jump(ahead)}
            />
          );
        })}
      </Chips>
      <Calendar key={jumpedTo} today={todayIso()} min={min} value={day} onPick={setDay} />
      <SheetActions>
        <Button disabled={!day} onClick={() => day && onPick(day)}>
          {day ? buttonLabel(goalDay(day)) : copy.common.pickDay}
        </Button>
      </SheetActions>
    </>
  );
}
