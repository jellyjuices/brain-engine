import styles from "./select.module.css";
import { useId } from "react";
import { Select as GooseSelect } from "goose-ds";
import { CaretDownIcon, CheckIcon } from "@/components/icons/phosphor/index.ts";

export type SelectItem = { value: string; label: string; disabled?: boolean };

export type SelectProps = {
  label: string;
  items: SelectItem[];
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
};

const CLASS_NAMES = {
  popup: styles.content,
  title: styles.title,
  value: styles.value,
  chevron: styles.caret,
  option: styles.item,
  label: styles.itemLabel,
  check: styles.check,
};

export const Select = ({
  label,
  items,
  value,
  onValueChange,
  placeholder,
  disabled,
}: SelectProps) => {
  const id = useId();
  return (
    <div className={styles.select}>
      <label htmlFor={id} className={styles.labelText}>
        {label}
      </label>
      <GooseSelect
        id={id}
        className={styles.trigger}
        classNames={CLASS_NAMES}
        label={label}
        sheetTitle={label}
        options={items}
        value={value}
        onValueChange={(next) => next !== null && onValueChange?.(next)}
        placeholder={placeholder}
        disabled={disabled}
        chevronIcon={<CaretDownIcon aria-hidden />}
        checkIcon={<CheckIcon aria-hidden weight="bold" />}
      />
    </div>
  );
};
