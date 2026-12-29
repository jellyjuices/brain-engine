import clsx from "clsx";
import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { leaveUnsaved } from "@/components/sheet/leave-sheet.ts";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import styles from "./one-field-sheet.module.css";

export interface FieldHelp {
  text: string;
  tone?: "default" | "alert";
  refuses?: boolean;
}

export interface OneFieldWords {
  title: string;
  label: string;
  button: string;
  context?: string;
  hideLabel?: boolean;
  multiline?: boolean;
  optional?: boolean;
  secret?: boolean;
  password?: boolean;
  help?: (typed: string) => FieldHelp | undefined;
}

interface OneFieldFormProps {
  words: OneFieldWords;
  start: string;
  onChange: (text: string) => void;
  onSave: (text: string) => void;
}

function OneFieldForm({ words, start, onChange, onSave }: OneFieldFormProps) {
  const [text, setText] = useState(start);
  const typed = words.password ? text : text.trim();
  const help = words.help?.(typed);
  const canSave = (words.optional || !!typed) && !help?.refuses;

  function change(next: string) {
    setText(next);
    onChange(next);
  }

  function save() {
    if (canSave) onSave(typed);
  }

  return (
    <>
      <SheetHead title={words.title} context={words.context} />
      <TextField
        label={words.label}
        hideLabel={words.hideLabel}
        multiline={words.multiline}
        secret={words.secret || words.password}
        autoFocus
        value={text}
        onChange={change}
        onEnter={save}
      />
      {help && (
        <p role="status" className={clsx(styles.help, help.tone === "alert" && styles.alert)}>
          {help.text}
        </p>
      )}
      <SheetActions>
        <Button disabled={!canSave} onClick={save}>
          {words.button}
        </Button>
      </SheetActions>
    </>
  );
}

export async function oneFieldSheet(
  words: OneFieldWords,
  start = "",
  typed = start,
): Promise<string | null> {
  const live = { text: typed };
  const answer = await openSheet<string>(words.title, (finish) => (
    <OneFieldForm
      words={words}
      start={typed}
      onChange={(text) => (live.text = text)}
      onSave={finish}
    />
  ));
  const isUnchanged = words.password || live.text.trim() === start.trim();
  if (answer !== null || isUnchanged) return answer;
  return (await leaveUnsaved(words.label)) ? null : oneFieldSheet(words, start, live.text);
}
