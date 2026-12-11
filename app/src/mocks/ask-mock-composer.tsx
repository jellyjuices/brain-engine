import { ArrowUpIcon } from "@phosphor-icons/react";
import { TextArea } from "@/components/field/text-area.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { ASK_WORDS } from "./ask-mock-words.ts";

const BOX = {
  display: "flex",
  alignItems: "flex-end",
  gap: "var(--space-sm)",
  padding: "var(--space-sm) var(--space-sm) var(--space-sm) var(--space-lg)",
  border: "0.0625rem solid var(--border-primary)",
  borderRadius: "var(--radius-lg)",
  background: "var(--background-secondary)",
  viewTransitionName: "ask-composer",
} as const;

type ComposerProps = {
  value: string;
  busy: boolean;
  onChange: (value: string) => void;
  onSend: () => void;
};

export function AskComposer({ value, busy, onChange, onSend }: ComposerProps) {
  const ready = value.trim() !== "" && !busy;
  return (
    <div style={BOX}>
      <TextArea
        rows={2}
        value={value}
        placeholder={ASK_WORDS.placeholder}
        aria-label={ASK_WORDS.placeholder}
        style={{ flex: 1, alignSelf: "center" }}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.shiftKey) return;
          e.preventDefault();
          if (ready) onSend();
        }}
      />
      <IconButton
        icon={ArrowUpIcon}
        label={ASK_WORDS.send}
        variant="primary"
        disabled={!ready}
        onClick={onSend}
      />
    </div>
  );
}
