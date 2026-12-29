import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import styles from "./plugins.module.css";

export function SetupDone({ now, onDone }: { now?: string; onDone: () => void }) {
  return (
    <>
      {now && (
        <p role="status" className={styles.now}>
          {now}
        </p>
      )}
      <Button block size="lg" autoFocus onClick={onDone}>
        {copy.common.done}
      </Button>
    </>
  );
}
