import { useState } from "react";
import type { GoalView } from "@shared/todos/index.ts";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { openSheet, type Finish } from "@/components/sheet/open-sheet.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { fieldLabel, fieldText, type GoalField } from "@/lib/notes/goal-fields.ts";
import { copy } from "@/content/index.ts";

interface Draft {
  text?: string;
}

interface FormProps {
  goal: GoalView;
  field: GoalField;
  draft: Draft;
  finish: Finish<string>;
}

export async function goalFieldSheet(
  goal: GoalView,
  field: GoalField,
  typed?: string,
): Promise<string | null> {
  const label = fieldLabel(field);
  const draft: Draft = { text: typed };
  const text = await openSheet<string>(copy.goals.fields.change(label), (finish) => (
    <GoalFieldForm goal={goal} field={field} draft={draft} finish={finish} />
  ));
  const unsaved = draft.text !== undefined && draft.text.trim() !== fieldText(goal, field);
  if (text !== null || !unsaved) return text;
  const answer = await confirmSheet(
    copy.goals.fields.leaveTitle,
    copy.goals.fields.leaveBody(label),
    [
      { id: "keep", label: copy.goals.fields.keepEditing },
      { id: "leave", label: copy.goals.fields.leave, variant: "outlined" },
    ],
  );
  return answer === "leave" ? null : goalFieldSheet(goal, field, draft.text);
}

function GoalFieldForm({ goal, field, draft, finish }: FormProps) {
  const label = fieldLabel(field);
  const [text, setText] = useState(draft.text ?? fieldText(goal, field));
  const ready = field !== "title" || text.trim() !== "";

  function edit(next: string) {
    draft.text = next;
    setText(next);
  }

  return (
    <>
      <SheetHead title={copy.goals.fields.change(label)} context={goal.title} />
      <TextField
        label={label}
        hideLabel
        autoFocus
        multiline={field === "description" || field === "why"}
        placeholder={field === "when" ? copy.goals.fields.whenHint : undefined}
        value={text}
        onChange={edit}
        onEnter={() => ready && finish(text)}
      />
      <SheetActions>
        <Button disabled={!ready} onClick={() => finish(text)}>
          {copy.common.save}
        </Button>
      </SheetActions>
    </>
  );
}
