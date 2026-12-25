import type { CSSProperties, Ref, SyntheticEvent } from "react";
import clsx from "clsx";
import lock from "@/screens/lock/lock.module.css";
import { WORKING_CODE } from "./pairing-data.ts";
import { LINK_WORDS } from "./pairing-words.ts";
import type { CodeState } from "./use-pairing-code.ts";
import styles from "./pairing-code-field.module.css";

const LETTERS = 8;

export interface PairingCodeFieldProps {
  code: string;
  state: CodeState;
  describedBy: string;
  inputRef: Ref<HTMLInputElement>;
  onType: (typed: string) => void;
}

function holdCaret(event: SyntheticEvent<HTMLInputElement>) {
  const input = event.currentTarget;
  const end = input.value.length;
  const start = end === WORKING_CODE.length ? 0 : end;
  if (input.selectionStart !== start || input.selectionEnd !== end)
    input.setSelectionRange(start, end);
}

export function PairingCodeField({
  code,
  state,
  describedBy,
  inputRef,
  onType,
}: PairingCodeFieldProps) {
  const letters = code.replace(" ", "");
  const refused = state === "wrong" || state === "ended";
  return (
    <div
      className={clsx(
        styles.field,
        refused && [styles.isRefused, lock.shake],
        state === "checking" && styles.isChecking,
      )}
    >
      <input
        ref={inputRef}
        className={styles.input}
        type="text"
        name="one-time-code"
        autoComplete="one-time-code"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="done"
        autoFocus
        aria-label={LINK_WORDS.codeLabel}
        aria-describedby={describedBy}
        aria-invalid={refused || undefined}
        readOnly={state === "checking"}
        value={code}
        onChange={(event) => onType(event.target.value)}
        onSelect={holdCaret}
      />
      <div className={styles.letters} aria-hidden="true">
        {Array.from({ length: LETTERS }, (_, i) => (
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
