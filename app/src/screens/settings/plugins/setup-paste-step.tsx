import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import type { PluginField } from "@/lib/sync/plugins-api.ts";
import styles from "./plugins.module.css";

const words = copy.plugins;

export interface SetupPasteStepProps {
  title: string;
  field: PluginField;
  last: boolean;
  busy: boolean;
  sending: boolean;
  onNext: () => void;
  onCopy: () => void;
}

export function SetupPasteStep(props: SetupPasteStepProps) {
  const { title, field, last, busy, sending, onNext, onCopy } = props;
  return (
    <div className={styles.step}>
      <p>{field.help}</p>
      <Button
        block
        autoFocus
        busy={sending}
        busyLabel={words.connecting(title)}
        disabled={busy}
        onClick={onNext}
      >
        {last ? words.finish : words.next}
      </Button>
      <Button block variant="ghost" disabled={busy} onClick={onCopy}>
        {words.copyAgain(field.label)}
      </Button>
    </div>
  );
}
