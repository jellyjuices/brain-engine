import styles from "./care-panel.module.css";
import { Button } from "@/components/button/button.tsx";
import { Panel } from "@/components/panel/panel.tsx";
import { CARE_CALL, CARE_TEXT } from "@/lib/platform/care.ts";
import { copy } from "@/content/index.ts";

export function CarePanel({ title }: { title?: string }) {
  return (
    <Panel>
      {title && <p className={styles.carePanel}>{title}</p>}
      <Button block href={CARE_CALL}>
        {copy.care.call}
      </Button>
      <Button block variant="outlined" href={CARE_TEXT}>
        {copy.care.text}
      </Button>
    </Panel>
  );
}
