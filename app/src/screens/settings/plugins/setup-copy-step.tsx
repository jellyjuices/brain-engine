import { CopyIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import type { PluginField } from "@/lib/sync/plugins-api.ts";
import styles from "./plugins.module.css";

const words = copy.plugins;

export interface SetupCopyStepProps {
  field: PluginField;
  busy: boolean;
  onCopy: () => void;
}

export function SetupCopyStep({ field, busy, onCopy }: SetupCopyStepProps) {
  const { label, caution, value, unavailable } = field;
  return (
    <div className={styles.step}>
      {unavailable && <p>{words.states.planned}</p>}
      {caution ? <p>{caution}</p> : <p className={styles.value}>{value}</p>}
      <Button block icon={CopyIcon} autoFocus disabled={busy || unavailable} onClick={onCopy}>
        {words.copyField(label)}
      </Button>
    </div>
  );
}
