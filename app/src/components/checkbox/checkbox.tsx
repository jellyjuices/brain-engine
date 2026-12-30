import clsx from "clsx";
import { Checkbox as GooseCheckbox } from "goose-ds";
import { CheckIcon } from "@/components/icons/phosphor/index.ts";
import hit from "../hit-area/hit-area.module.css";
import styles from "./checkbox.module.css";

export interface CheckboxProps {
  checked?: boolean;
  shape?: "round" | "square";
  label?: string;
  disabled?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

export function Checkbox({
  checked = false,
  shape = "round",
  label,
  disabled,
  onCheckedChange,
}: CheckboxProps) {
  const className = clsx(styles.check, styles[shape], disabled && styles.isDisabled);
  if (!onCheckedChange)
    return (
      <span className={className} data-state={checked ? "checked" : "unchecked"} aria-hidden>
        {checked && <CheckIcon className={styles.mark} weight="bold" />}
      </span>
    );
  return (
    <GooseCheckbox
      className={clsx(styles.field, hit.checkbox, styles[shape], disabled && styles.isDisabled)}
      checked={checked}
      disabled={disabled}
      aria-label={label}
      onCheckedChange={(value) => onCheckedChange(value === true)}
      checkIcon={<CheckIcon weight="bold" aria-hidden />}
    />
  );
}
