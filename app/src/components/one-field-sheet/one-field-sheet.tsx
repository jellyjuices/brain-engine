import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { openSheet, type Finish } from "@/components/sheet/open-sheet.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";

export interface OneFieldWords {
  title: string;
  label: string;
  button: string;
}

function OneFieldForm({ words, finish }: { words: OneFieldWords; finish: Finish<string> }) {
  const [text, setText] = useState("");
  const typed = text.trim();
  function save() {
    if (typed) finish(typed);
  }
  return (
    <>
      <SheetHead title={words.title} />
      <TextField label={words.label} autoFocus value={text} onChange={setText} onEnter={save} />
      <SheetActions>
        <Button disabled={!typed} onClick={save}>
          {words.button}
        </Button>
      </SheetActions>
    </>
  );
}

export function oneFieldSheet(words: OneFieldWords): Promise<string | null> {
  return openSheet<string>(words.title, (finish) => <OneFieldForm words={words} finish={finish} />);
}
