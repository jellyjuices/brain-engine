import styles from "./field.module.css";
import type { Ref } from "react";
import { Field, TextArea, TextInput } from "goose-ds";

export interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hideLabel?: boolean;
  multiline?: boolean;
  secret?: boolean;
  autoFocus?: boolean;
  autoCapitalize?: "sentences" | "words" | "off";
  enterKeyHint?: "done" | "next";
  onEnter?: () => void;
  inputRef?: Ref<HTMLInputElement & HTMLTextAreaElement>;
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  hideLabel,
  multiline,
  secret,
  autoFocus,
  autoCapitalize = "sentences",
  enterKeyHint = "done",
  onEnter,
  inputRef,
}: TextFieldProps) {
  const shared = {
    className: styles.box,
    classNames: { input: styles.boxControl },
    placeholder,
    autoFocus,
    autoCapitalize,
    autoComplete: "off",
    enterKeyHint,
    value,
  };
  return (
    <Field
      label={label}
      hideLabel={hideLabel}
      className={styles.field}
      classNames={{ label: styles.label }}
    >
      {multiline ? (
        <TextArea {...shared} ref={inputRef} minRows={2} onValueChange={onChange} />
      ) : (
        <TextInput
          {...shared}
          ref={inputRef}
          type={secret ? "password" : "text"}
          onValueChange={onChange}
          onKeyDown={(e) => e.key === "Enter" && onEnter?.()}
        />
      )}
    </Field>
  );
}
