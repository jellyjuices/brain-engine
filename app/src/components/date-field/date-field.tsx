import { DatePicker } from "goose-ds";
import { CalendarBlankIcon } from "@/components/icons/phosphor/index.ts";
import { CALENDAR_LABELS, FIRST_YEAR_DAY } from "@/components/calendar/calendar-parts.tsx";
import calendar from "@/components/calendar/calendar.module.css";
import { longDate } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";
import styles from "./date-field.module.css";

export type DateFieldProps = {
  label: string;
  value?: string;
  onChange: (iso: string) => void;
  placeholder?: string;
  disabled?: boolean;
  min?: string;
  max?: string;
  yearSteps?: boolean;
};

const CLASS_NAMES = {
  popup: styles.popover,
  trigger: styles.control,
  value: styles.value,
  icon: styles.icon,
  calendar: calendar.calendar,
};

export function DateField({
  label,
  value,
  onChange,
  placeholder = copy.common.pickDay,
  disabled,
  min,
  max,
  yearSteps,
}: DateFieldProps) {
  const shown = value ? longDate(value) : placeholder;
  return (
    <div className={styles.dateField}>
      <span className={styles.label}>{label}</span>
      <DatePicker
        className={styles.trigger}
        classNames={CLASS_NAMES}
        {...CALENDAR_LABELS}
        label={`${label}: ${shown}`}
        sheetTitle={label}
        value={value ?? null}
        onValueChange={(next) => next && onChange(next)}
        placeholder={placeholder}
        formatValue={longDate}
        icon={<CalendarBlankIcon aria-hidden />}
        disabled={disabled}
        min={min ?? (yearSteps ? FIRST_YEAR_DAY : undefined)}
        max={max}
        weekStartsOn={0}
      />
    </div>
  );
}
