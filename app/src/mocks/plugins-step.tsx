import { useState } from "react";
import { CopyIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import type { MockPlugin, PluginField } from "./plugins-data.ts";
import { copyText, isBadAddress, type SetupStep } from "./plugins-steps.ts";
import { PLUGIN_WORDS } from "./plugins-words.ts";
import styles from "./plugins-mock.module.css";

interface StepBodyProps {
  plugin: MockPlugin;
  field: PluginField;
  last: boolean;
  busy: boolean;
  onNext: (value?: string) => void;
}

function TypeStep({ plugin, field, last, busy, onNext }: StepBodyProps) {
  const secret = field.kind === "secret";
  const [text, setText] = useState(secret ? "" : (field.value ?? ""));
  const [refused, setRefused] = useState(false);
  const typed = text.trim();
  const kept = secret && !!field.value;

  function change(next: string) {
    setText(next);
    setRefused(false);
  }

  function next() {
    if (busy || (!typed && !kept)) return;
    if (isBadAddress(field.key, typed)) return setRefused(true);
    onNext(typed || field.value);
  }

  return (
    <div className={styles.step}>
      <TextField
        label={field.label}
        hideLabel
        value={text}
        secret={secret}
        placeholder={kept ? PLUGIN_WORDS.keyKept : undefined}
        autoCapitalize="off"
        autoFocus
        onChange={change}
        onEnter={next}
      />
      {refused ? (
        <p role="alert" className={styles.error}>
          {PLUGIN_WORDS.badAddress}
        </p>
      ) : (
        <p>{field.help}</p>
      )}
      <Button
        block
        busy={busy}
        busyLabel={PLUGIN_WORDS.connecting(plugin.title)}
        disabled={busy || (!typed && !kept)}
        onClick={next}
      >
        {last ? PLUGIN_WORDS.connect(plugin.title) : PLUGIN_WORDS.next}
      </Button>
    </div>
  );
}

function CopyStep({ plugin, field, onNext }: StepBodyProps) {
  function copyIt() {
    toast(PLUGIN_WORDS.copied(field.label));
    onNext();
  }

  return (
    <div className={styles.step}>
      {field.caution ? (
        <p>{field.caution}</p>
      ) : (
        <p className={styles.value}>{copyText(plugin, field)}</p>
      )}
      <Button block icon={CopyIcon} autoFocus onClick={copyIt}>
        {PLUGIN_WORDS.copyField(field.label)}
      </Button>
    </div>
  );
}

function PasteStep({ plugin, field, last, busy, onNext }: StepBodyProps) {
  return (
    <div className={styles.step}>
      <p>{field.help}</p>
      <Button
        block
        autoFocus
        busy={busy}
        busyLabel={PLUGIN_WORDS.connecting(plugin.title)}
        disabled={busy}
        onClick={() => onNext()}
      >
        {last ? PLUGIN_WORDS.finish : PLUGIN_WORDS.next}
      </Button>
      <Button
        block
        variant="ghost"
        disabled={busy}
        onClick={() => toast(PLUGIN_WORDS.copied(field.label))}
      >
        {PLUGIN_WORDS.copyAgain(field.label)}
      </Button>
    </div>
  );
}

const BODIES = { type: TypeStep, copy: CopyStep, paste: PasteStep };

export function PluginStep({ kind, ...props }: StepBodyProps & Pick<SetupStep, "kind">) {
  const Body = BODIES[kind];
  return <Body {...props} />;
}
