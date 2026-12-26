import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import styles from "./todos.module.css";

export function MoreNoDate({ count, onOpen }: { count: number; onOpen: () => void }) {
  if (count === 0) return null;
  return (
    <div className={styles.more}>
      <Button variant="ghost" size="sm" onClick={onOpen}>
        {copy.todos.moreNoDate(count)}
      </Button>
    </div>
  );
}
