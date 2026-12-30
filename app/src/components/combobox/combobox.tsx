import clsx from "clsx";
import { useId, useState, type KeyboardEvent } from "react";
import { MagnifyingGlassIcon } from "@/components/icons/phosphor/index.ts";
import visually from "../visually-hidden/visually-hidden.module.css";
import styles from "./combobox.module.css";

export type Suggestion = { id: string; label: string; hint?: string };

export type ComboboxProps = {
  label: string;
  placeholder?: string;
  suggestions: Suggestion[];
  onPick?: (item: Suggestion) => void;
  disabled?: boolean;
  hideLabel?: boolean;
  value?: string;
  onValueChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
  clearOnPick?: boolean;
};

export function Combobox({
  label,
  placeholder,
  suggestions,
  onPick,
  disabled,
  hideLabel,
  value: controlled,
  onValueChange,
  onSubmit,
  clearOnPick,
}: ComboboxProps) {
  const id = useId();
  const [own, setOwn] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const value = controlled ?? own;
  const query = value.trim().toLowerCase();
  const items = query
    ? suggestions.filter((s) => s.label.toLowerCase().includes(query))
    : suggestions;
  const shown = open && items.length > 0;

  function setValue(next: string) {
    setOwn(next);
    onValueChange?.(next);
  }

  function pick(item: Suggestion) {
    setValue(clearOnPick ? "" : item.label);
    setOpen(false);
    onPick?.(item);
  }

  function move(step: number) {
    setOpen(true);
    setActive((i) => (i + step + items.length) % Math.max(items.length, 1));
  }

  function choose() {
    const item = items[active];
    if (item) pick(item);
  }

  const keys: Record<string, (() => void) | undefined> = {
    ArrowDown: () => move(1),
    ArrowUp: () => move(-1),
    Enter: shown ? choose : onSubmit && (() => onSubmit(value)),
  };

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") return setOpen(false);
    const run = Object.hasOwn(keys, e.key) ? keys[e.key] : undefined;
    if (!run) return;
    e.preventDefault();
    run();
  }

  return (
    <div className={clsx(styles.suggestInput, disabled && styles.isDisabled)}>
      <label htmlFor={id} className={clsx(styles.label, hideLabel && visually.hidden)}>
        {label}
      </label>
      <div className={styles.field}>
        <MagnifyingGlassIcon aria-hidden className={styles.icon} />
        <input
          id={id}
          className={styles.control}
          role="combobox"
          aria-expanded={shown}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={shown ? `${id}-${active}` : undefined}
          autoComplete="off"
          placeholder={placeholder}
          disabled={disabled}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
        />
      </div>
      <ul
        id={`${id}-list`}
        role="listbox"
        aria-label={label}
        className={styles.list}
        hidden={!shown}
      >
        {items.map((item, i) => (
          <li
            key={item.id}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === active}
            className={clsx(styles.option, i === active && styles.isActive)}
            onMouseDown={(e) => e.preventDefault()}
            onMouseEnter={() => setActive(i)}
            onClick={() => pick(item)}
          >
            <span className={styles.optionLabel}>{item.label}</span>
            {item.hint && <span className={styles.hint}>{item.hint}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
