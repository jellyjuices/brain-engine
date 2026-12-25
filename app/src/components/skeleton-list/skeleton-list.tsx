import { List } from "@/components/list/list.tsx";
import visually from "@/components/visually-hidden/visually-hidden.module.css";
import type { KindName } from "@/lib/notes/kinds.ts";
import { SkeletonRow } from "./skeleton-row.tsx";
import styles from "./skeleton-list.module.css";

const TITLE_WIDTHS = ["34%", "46%", "38%", "52%", "42%"];
const SUB_WIDTHS = ["24%", "20%", "28%", "22%", "26%"];

export interface SkeletonListProps {
  shapes: KindName[];
  label?: string;
}

export function SkeletonList({ shapes, label }: SkeletonListProps) {
  return (
    <div className={styles.skeletonList}>
      {label && (
        <p role="status" className={visually.hidden}>
          {label}
        </p>
      )}
      <div aria-hidden="true">
        <List>
          {shapes.map((shape, i) => (
            <SkeletonRow
              key={i}
              shape={shape}
              titleWidth={TITLE_WIDTHS[i % TITLE_WIDTHS.length]!}
              subWidth={SUB_WIDTHS[i % SUB_WIDTHS.length]!}
            />
          ))}
        </List>
      </div>
    </div>
  );
}
