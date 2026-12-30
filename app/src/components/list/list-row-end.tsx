import { CaretRightIcon, CircleNotchIcon } from "@/components/icons/phosphor/index.ts";
import type { ReactNode } from "react";
import { Icon } from "@/components/icon/icon.tsx";
import styles from "./list-row.module.css";

export interface ListRowEndProps {
  end?: ReactNode;
  mark?: string;
  busy?: boolean;
  chevron?: boolean;
}

export function ListRowEnd({ end, mark, busy, chevron }: ListRowEndProps) {
  if (!end && !mark && !busy && !chevron) return null;
  return (
    <span className={styles.end}>
      {end}
      {mark && <span role="img" aria-label={mark} className={styles.mark} />}
      {busy && <Icon icon={CircleNotchIcon} />}
      {chevron && <Icon icon={CaretRightIcon} />}
    </span>
  );
}
