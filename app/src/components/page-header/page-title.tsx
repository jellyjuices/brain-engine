import type { ClipboardEvent, CSSProperties, FocusEvent, KeyboardEvent } from "react";
import styles from "./page-header.module.css";

export interface PageTitleProps {
  title: string;
  label?: string;
  className?: string;
  onRename?: (title: string) => void;
}

function onPaste(e: ClipboardEvent<HTMLSpanElement>) {
  e.preventDefault();
  const plain = e.clipboardData.getData("text/plain").replace(/\s+/g, " ");
  document.execCommand("insertText", false, plain);
}

function settle(el: HTMLElement, title: string, onRename: (title: string) => void) {
  const typed = (el.textContent ?? "").replace(/\s+/g, " ").trim();
  if (!typed || typed === title) {
    el.textContent = title;
    return;
  }
  onRename(typed);
}

export function PageTitle({ title, label, className = styles.title, onRename }: PageTitleProps) {
  const style = { "--title-chars": Math.max(title.length, 8) } as CSSProperties;
  if (!onRename)
    return (
      <h1 className={className} style={style}>
        {title}
      </h1>
    );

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
        tabIndex={0}
        contentEditable
        suppressContentEditableWarning
        spellCheck
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onBlur={(e: FocusEvent<HTMLSpanElement>) => settle(e.currentTarget, title, onRename)}
      >
        {title}
      </span>
    </h1>
  );
}
