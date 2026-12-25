import { List } from "@/components/list/list.tsx";
import { PluginCard } from "@/components/plugin-card/plugin-card.tsx";
import visually from "@/components/visually-hidden/visually-hidden.module.css";
import { SkeletonBar } from "./skeleton-bar.tsx";
import styles from "./skeleton-list.module.css";

export interface SkeletonCardsProps {
  count: number;
  label: string;
}

const LINES = ["92%", "78%", "54%"];

export function SkeletonCards({ count, label }: SkeletonCardsProps) {
  return (
    <div className={styles.skeletonList}>
      <p role="status" className={visually.hidden}>
        {label}
      </p>
      <div aria-hidden="true">
        <List variant="gallery">
          {Array.from({ length: count }, (_, i) => (
            <div key={i} className={styles.row}>
              <PluginCard
                icon={null}
                state="available"
                title={<SkeletonBar width="70%" />}
                does={LINES.map((width) => (
                  <SkeletonBar key={width} width={width} />
                ))}
              />
            </div>
          ))}
        </List>
      </div>
    </div>
  );
}
