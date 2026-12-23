import { useState } from "react";
import { Calendar as GooseCalendar } from "goose-ds";
import { CALENDAR_CLASS_NAMES, CALENDAR_LABELS, FIRST_YEAR_DAY } from "./calendar-parts.tsx";
import styles from "./calendar.module.css";

export type CalendarProps = {
  today: string;
  value?: string;
  min?: string;
  max?: string;
  yearSteps?: boolean;
  onPick: (iso: string) => void;
};

export function Calendar({ today, value, min, max, yearSteps, onPick }: CalendarProps) {
  const [month, setMonth] = useState((value ?? today).slice(0, 7));
  return (
    <GooseCalendar
      className={styles.calendar}
      classNames={CALENDAR_CLASS_NAMES}
      {...CALENDAR_LABELS}
      value={value ?? null}
      onValueChange={(next) => next && onPick(next)}
      month={month}
      onMonthChange={setMonth}
      min={min ?? (yearSteps ? FIRST_YEAR_DAY : undefined)}
      max={max}
      weekStartsOn={0}
    />
  );
}
