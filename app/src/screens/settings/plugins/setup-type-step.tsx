import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { copy } from "@/content/index.ts";
import type { PluginField } from "@/lib/sync/plugins-api.ts";
import { isBadAddress } from "./plugin-steps.ts";
import styles from "./plugins.module.css";

const words = copy.plugins;

export interface SetupTypeStepProps {
  title: string;
  field: PluginField;
  last: boolean;
  busy: boolean;
  onNext: (typed?: string) => void;
}

export function SetupTypeStep({ title, field, last, busy, onNext }: SetupTypeStepProps) {
  const isSecret = field.kind === "secret";
  const [text, setText] = useState(field.value ?? "");
  const [refused, setRefused] = useState(false);
  const typed = text.trim();
  const isKept = isSecret && !!field.saved;
  const canGoOn = !busy && (!!typed || isKept);

  function change(next: string) {
    setText(next);
    setRefused(false);
  }

  function next() {
    if (!canGoOn) return;
    if (typed && isBadAddress(field.key, typed)) setRefused(true);
    else onNext(typed || undefined);
  }

  return (
    <div className={styles.step}>
      <TextField
        label={field.label}
        hideLabel
        value={text}
        secret={isSecret}
        placeholder={isKept ? words.keyKept : undefined}
        autoCapitalize="off"
        autoFocus
        onChange={change}
        onEnter={next}
      />
      {refused ? (
        <p role="alert" className={styles.error}>
          {words.badAddress}
        </p>
      ) : (
        <p>{field.help}</p>
      )}
      <Button
        block
        busy={busy}
        busyLabel={words.connecting(title)}
        disabled={!canGoOn}
        onClick={next}
      >
        {last ? words.connect(title) : words.next}
      </Button>
    </div>
  );
}
