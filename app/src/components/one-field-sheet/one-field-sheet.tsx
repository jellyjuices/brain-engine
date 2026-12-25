import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { leaveUnsaved } from "@/components/sheet/leave-sheet.ts";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";

export interface OneFieldWords {
  title: string;
  label: string;
  button: string;
  secret?: boolean;
}

interface OneFieldFormProps {
  words: OneFieldWords;
  start: string;
  onChange: (text: string) => void;
  onSave: (text: string) => void;
}

function OneFieldForm({ words, start, onChange, onSave }: OneFieldFormProps) {
  const [text, setText] = useState(start);
  const typed = text.trim();

  function change(next: string) {
    setText(next);
    onChange(next);
  }

  function save() {
    if (typed) onSave(typed);
  }

  return (
    <>
      <SheetHead title={words.title} />
      <TextField
        label={words.label}
        secret={words.secret}
        autoFocus
        value={text}
        onChange={change}
        onEnter={save}
      />
      <SheetActions>
        <Button disabled={!typed} onClick={save}>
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
  if (answer !== null || live.text.trim() === start.trim()) return answer;
  return (await leaveUnsaved(words.label)) ? null : oneFieldSheet(words, start, live.text);
}
