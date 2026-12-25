import { ListRow } from "@/components/list/list-row.tsx";
import type { KindName } from "@/lib/notes/kinds.ts";
import { SkeletonBar } from "./skeleton-bar.tsx";
import styles from "./skeleton-list.module.css";

export interface SkeletonRowProps {
  shape: KindName;
  titleWidth: string;
  subWidth: string;
}

export function SkeletonRow({ shape, titleWidth, subWidth }: SkeletonRowProps) {
  return (
    <div className={styles.row}>
      <ListRow
        shape={shape}
        icon={null}
        title={<SkeletonBar width={titleWidth} />}
        sub={<SkeletonBar width={subWidth} />}
      />
    </div>
  );
}
