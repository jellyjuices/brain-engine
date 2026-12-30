import clsx from "clsx";
import type { Icon } from "@/components/icons/phosphor/index.ts";
import {
  CalendarBlankIcon,
  CircleDashedIcon,
  ClockCountdownIcon,
  HourglassMediumIcon,
} from "@/components/icons/phosphor/index.ts";
import type { WhenStatus } from "@/lib/design/when.ts";
import { copy } from "@/content/index.ts";
import { VisuallyHidden } from "goose-ds";
import styles from "./when-chip.module.css";

export type WhenChipProps = {
  label: string;
  status: WhenStatus;
  statusLabel?: string;
};

const glyphs: Record<WhenStatus, Icon> = {
  overdue: ClockCountdownIcon,
  waiting: HourglassMediumIcon,
  today: CalendarBlankIcon,
  due: CalendarBlankIcon,
  someday: CircleDashedIcon,
};

export function WhenChip({ label, status, statusLabel }: WhenChipProps) {
  const Glyph = glyphs[status];
  return (
    <span className={clsx(styles.whenChip, styles[status])}>
      <Glyph
        aria-hidden
        weight={status === "overdue" ? "bold" : "regular"}
        className={styles.glyph}
      />
      {statusLabel && <VisuallyHidden>{statusLabel} </VisuallyHidden>}
      {status === "waiting" && label !== copy.common.onHold ? "@" : ""}
      {label}
    </span>
  );
}
