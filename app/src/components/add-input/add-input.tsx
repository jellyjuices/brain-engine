import styles from "./add-input.module.css";
import type { ClipboardEvent, FormEvent, KeyboardEvent, Ref } from "react";
import clsx from "clsx";
import { copy } from "@/content/index.ts";

export interface AddInputProps {
  ref: Ref<HTMLDivElement>;
  variant?: "primary" | "secondary";
  kind?: "todo" | "journal";
  about?: string;
  words?: { label: string; hint: string };
  hint?: string;
  full?: boolean;
  hidden?: boolean;
  size?: "md" | "lg";
  enterHint?: "next" | "done";
  onEnter?: () => void;
  onInput: (e: FormEvent) => void;
  onPaste: (e: ClipboardEvent) => void;
  onSelect: () => void;
  onKeyDown: (e: KeyboardEvent) => void;
}

function inputWords(kind: AddInputProps["kind"], about?: string) {
  if (kind === "todo") return { label: copy.add.todo, hint: copy.add.todoHint };
  if (about) return { label: copy.common.note, hint: copy.add.noteAbout(about) };
  return { label: copy.add.journal, hint: copy.add.writePlaceholder };
}

export function AddInput({
  ref,
  variant = "primary",
  kind,
  about,
  words = inputWords(kind, about),
  hint = words.hint,
  full = false,
  hidden = false,
  size = "md",
  enterHint,
  onEnter,
  onInput,
  onPaste,
  onSelect,
  onKeyDown,
}: AddInputProps) {
  function onKey(e: KeyboardEvent) {
    if (!onEnter || e.key !== "Enter" || e.nativeEvent.isComposing) return onKeyDown(e);
    e.preventDefault();
    onEnter();
  }

  return (
    <div
      ref={ref}
      className={clsx(
        variant === "secondary" ? styles.pageInput : styles.addInput,
        variant === "primary" && kind !== "todo" && styles.addInputJournal,
        full && styles.isFull,
        size === "lg" && styles.lg,
      )}
      hidden={hidden}
      role="textbox"
      tabIndex={0}
      aria-multiline={!onEnter}
      enterKeyHint={enterHint}
      aria-label={words.label}
      data-placeholder={hint}
      contentEditable="plaintext-only"
      spellCheck
      autoCapitalize="sentences"
      suppressContentEditableWarning
      onInput={onInput}
      onPaste={onPaste}
      onSelect={onSelect}
      onKeyUp={onSelect}
      onKeyDown={onKey}
    />
  );
}
