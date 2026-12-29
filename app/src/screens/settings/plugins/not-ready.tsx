import { Panel } from "@/components/panel/panel.tsx";
import { copy } from "@/content/index.ts";
import styles from "./plugins.module.css";

export function NotReady({ title }: { title: string }) {
  return (
    <Panel>
      <div className={styles.notice}>
        <p>{copy.plugins.notReady(title)}</p>
        <p className={styles.help}>{copy.plugins.notReadyNow(title)}</p>
      </div>
    </Panel>
  );
}
