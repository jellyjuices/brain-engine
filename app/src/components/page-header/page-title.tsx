import type { ClipboardEvent, CSSProperties, FocusEvent, KeyboardEvent } from "react";
import styles from "./page-header.module.css";

export interface PageTitleProps {
  title: string;
  label?: string;
  hint?: string;
  className?: string;
  onRename?: (title: string) => void;
  onTitleInput?: (title: string) => void;
}

function onPaste(e: ClipboardEvent<HTMLSpanElement>) {
  e.preventDefault();
  const plain = e.clipboardData.getData("text/plain").replace(/\s+/g, " ");
  document.execCommand("insertText", false, plain);
}

function typedIn(el: HTMLElement): string {
  return (el.textContent ?? "").replace(/\s+/g, " ").trim();
}

export function PageTitle({
  title,
  label,
  hint,
  className = styles.title,
  onRename,
  onTitleInput,
}: PageTitleProps) {
  const style = { "--title-chars": Math.max((title || hint || "").length, 8) } as CSSProperties;
  if (!onRename)
    return (
      <h1 className={className} style={style}>
        {title}
      </h1>
    );

  function onBlur({ currentTarget: el }: FocusEvent<HTMLSpanElement>) {
    const typed = typedIn(el);
    const isKept = typed === title || (!typed && hint === undefined);
    if (isKept) el.textContent = title;
    else onRename?.(typed);
  }

  function onKeyDown(e: KeyboardEvent<HTMLSpanElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      e.currentTarget.blur();
    }
    if (e.key === "Escape") {
      e.currentTarget.textContent = title;
      e.currentTarget.blur();
    }
  }

  return (
    <h1 className={className} style={style}>
      <span
        className={styles.titleEdit}
        role="textbox"
        aria-label={label}
        data-placeholder={hint}
        tabIndex={0}
        contentEditable
        suppressContentEditableWarning
        spellCheck
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onInput={(e) => onTitleInput?.(typedIn(e.currentTarget))}
        onBlur={onBlur}
      >
        {title}
      </span>
    </h1>
  );
}
