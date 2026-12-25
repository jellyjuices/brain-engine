import type { ReactNode } from "react";
import { ListRow } from "@/components/list/list-row.tsx";
import type { KindName } from "@/lib/notes/kinds.ts";
import styles from "./skeleton-list.module.css";

export interface SkeletonRowProps {
  shape: KindName;
  titleWidth: string;
  subWidth: string;
}

function bar(width: string): ReactNode {
  return (
    <span className={styles.words}>
      <span className={styles.bar} style={{ inlineSize: width }} />
    </span>
  );
}

export function SkeletonRow({ shape, titleWidth, subWidth }: SkeletonRowProps) {
  return (
    <div className={styles.row}>
      <ListRow shape={shape} icon={null} title={bar(titleWidth)} sub={bar(subWidth)} />
    </div>
  );
}
