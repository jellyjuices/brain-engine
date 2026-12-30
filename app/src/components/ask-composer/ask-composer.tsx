import { TextArea } from "@/components/field/text-area.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { ArrowUpIcon } from "@/components/icons/phosphor/index.ts";
import { copy } from "@/content/index.ts";
import type { KeyboardEvent } from "react";
import styles from "./ask-composer.module.css";

export function AskComposer({
  value,
  busy,
  onChange,
  onSend,
}: {
  value: string;
  busy: boolean;
  onChange: (value: string) => void;
  onSend: () => void;
}) {
  const ready = value.trim() !== "" && !busy;

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (ready) {
        onSend();
      }
    }
  }

  return (
    <div className={styles.box}>
      <TextArea
        rows={2}
        value={value}
        placeholder={copy.ask.placeholder}
        aria-label={copy.ask.placeholder}
        className={styles.field}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      <IconButton
        icon={ArrowUpIcon}
        label={copy.ask.send}
        variant="primary"
        disabled={!ready}
        onClick={onSend}
      />
    </div>
  );
}
