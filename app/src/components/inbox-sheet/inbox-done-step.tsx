import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { InboxSheetHeader } from "./inbox-sheet-header.tsx";
import type { InboxStepProps } from "./inbox-sheet.tsx";
import { copy } from "@/content/index.ts";

export interface InboxDoneStepProps extends InboxStepProps {
  onDone: (happened: string) => void;
}

export function InboxDoneStep({ item, show, onDone }: InboxDoneStepProps) {
  const [said, setSaid] = useState("");
  return (
    <>
      <InboxSheetHeader item={item} title={copy.todo.markDoneTitle} onBack={() => show("menu")} />
      <TextField
        label={copy.todo.whatHappened}
        placeholder={copy.todo.whatHappenedPlaceholder}
        multiline
        autoFocus
        enterKeyHint="done"
        value={said}
        onChange={setSaid}
      />
      <SheetActions>
        <Button variant="primary" onClick={() => onDone(said)}>
          {copy.todo.markDone}
        </Button>
      </SheetActions>
    </>
  );
}
