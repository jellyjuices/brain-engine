import { useState } from "react";
import type { GoalView } from "@shared/todos/index.ts";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { leaveUnsaved } from "@/components/sheet/leave-sheet.ts";
import { openSheet, type Finish } from "@/components/sheet/open-sheet.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { fieldLabel, fieldText, type GoalField } from "@/lib/notes/goal-fields.ts";
import { copy } from "@/content/index.ts";

const CAN_BE_EMPTY: ReadonlySet<GoalField> = new Set(["description", "notes"]);

interface Draft {
  text?: string;
}

interface FormProps {
  goal: GoalView;
  field: GoalField;
  draft: Draft;
  finish: Finish<string>;
}

interface SheetWords {
  title: string;
  button: string;
  context?: string;
}

function sheetWords(goal: GoalView, field: GoalField): SheetWords {
  if (field === "why") return copy.goals.whySheet;
  const title = copy.goals.fields.change(fieldLabel(field));
  return { title, button: copy.common.save, context: goal.title };
}

export async function goalFieldSheet(
  goal: GoalView,
  field: GoalField,
  typed?: string,
): Promise<string | null> {
  const draft: Draft = { text: typed };
  const text = await openSheet<string>(sheetWords(goal, field).title, (finish) => (
    <GoalFieldForm goal={goal} field={field} draft={draft} finish={finish} />
  ));
  const unsaved = draft.text !== undefined && draft.text.trim() !== fieldText(goal, field);
  if (text !== null || !unsaved) return text;
  return (await leaveUnsaved(fieldLabel(field))) ? null : goalFieldSheet(goal, field, draft.text);
}

function GoalFieldForm({ goal, field, draft, finish }: FormProps) {
  const words = sheetWords(goal, field);
  const [text, setText] = useState(draft.text ?? fieldText(goal, field));
  const ready = CAN_BE_EMPTY.has(field) || text.trim() !== "";

  function edit(next: string) {
    draft.text = next;
    setText(next);
  }

  return (
    <>
      <SheetHead title={words.title} context={words.context} />
      <TextField
        label={fieldLabel(field)}
        hideLabel={field !== "why"}
        autoFocus
        multiline={field !== "title"}
        value={text}
        onChange={edit}
        onEnter={() => ready && finish(text)}
      />
      <SheetActions>
        <Button disabled={!ready} onClick={() => finish(text)}>
          {words.button}
        </Button>
      </SheetActions>
    </>
  );
}
