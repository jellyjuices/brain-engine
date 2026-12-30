import { CaretLeftIcon, CaretRightIcon } from "@/components/icons/phosphor/index.ts";
import { copy } from "@/content/index.ts";
import styles from "./calendar.module.css";

export const FIRST_YEAR_DAY = "1900-01-01";

export const CALENDAR_CLASS_NAMES = {
  header: styles.header,
  title: styles.title,
  jump: styles.jump,
  grid: styles.grid,
  row: styles.row,
  weekday: styles.weekday,
  cell: styles.cell,
  day: styles.day,
  picker: styles.picker,
  pick: styles.pick,
};

export const CALENDAR_LABELS = {
  previousMonthLabel: copy.common.previousMonth,
  nextMonthLabel: copy.common.nextMonth,
  previousIcon: <CaretLeftIcon aria-hidden weight="bold" />,
  nextIcon: <CaretRightIcon aria-hidden weight="bold" />,
};
