import type { CSSProperties, SyntheticEvent } from "react";
import clsx from "clsx";
import { copy } from "@/content/index.ts";
import { CODE_LETTERS, isFullCode } from "@/lib/lock/link-code.ts";
import styles from "./link-code-field.module.css";

export interface LinkCodeFieldProps {
  code: string;
  checking: boolean;
  describedBy: string;
  onType: (typed: string) => void;
}

function holdCaret(event: SyntheticEvent<HTMLInputElement>) {
  const input = event.currentTarget;
  const end = input.value.length;
  const start = isFullCode(input.value) ? 0 : end;
  if (input.selectionStart !== start || input.selectionEnd !== end)
    input.setSelectionRange(start, end);
}

export function LinkCodeField({ code, checking, describedBy, onType }: LinkCodeFieldProps) {
  const letters = code.replace(" ", "");
  return (
    <div className={clsx(styles.field, checking && styles.isChecking)}>
      <input
        className={styles.input}
        type="text"
        name="one-time-code"
        autoComplete="one-time-code"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="done"
        autoFocus
        aria-label={copy.pairing.codeLabel}
        aria-describedby={describedBy}
        readOnly={checking}
        value={code}
        onChange={(event) => onType(event.target.value)}
        onSelect={holdCaret}
      />
      <div className={styles.letters} aria-hidden="true">
        {Array.from({ length: CODE_LETTERS }, (_, i) => (
          <span
            key={i}
            style={{ "--order": i } as CSSProperties}
            className={clsx(
              styles.letter,
              letters[i] && styles.isFilled,
              i === letters.length && styles.isNext,
            )}
          >
            {letters[i]}
          </span>
        ))}
      </div>
    </div>
  );
}
