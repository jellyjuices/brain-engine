import { useState } from "react";
import type { GoalView } from "@shared/todos/index.ts";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { GoalAreas } from "@/components/goal-areas/goal-areas.tsx";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { openSheet, type Finish } from "@/components/sheet/open-sheet.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { areaChoices } from "@/lib/notes/goal-draft.ts";
import { fieldLabel, fieldText, statusLabel, type GoalField } from "@/lib/notes/goal-fields.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import type { GoalFieldsPayload } from "@/lib/sync/goal-writes.ts";
import { copy } from "@/content/index.ts";

type GoalPatch = Omit<GoalFieldsPayload, "path" | "base" | "notes">;

interface Draft {
  text?: string;
}

interface FormProps {
  goal: GoalView;
  field: GoalField;
  notes: StoredNote[];
  draft: Draft;
  finish: Finish<GoalPatch>;
}

export async function goalFieldSheet(
  goal: GoalView,
  field: GoalField,
  notes: StoredNote[],
  typed?: string,
): Promise<GoalPatch | null> {
  const draft: Draft = { text: typed };
  const patch = await openSheet<GoalPatch>(
    copy.goals.fields.change(fieldLabel(field)),
    (finish) => (
      <GoalFieldForm goal={goal} field={field} notes={notes} draft={draft} finish={finish} />
    ),
  );
  const unsaved = draft.text !== undefined && draft.text.trim() !== fieldText(goal, field);
  if (patch || !unsaved) return patch;
  const answer = await confirmSheet(copy.goals.fields.leaveTitle, copy.goals.fields.leaveBody, [
    { id: "keep", label: copy.goals.fields.keepEditing },
    { id: "leave", label: copy.goals.fields.leave, variant: "outlined" },
  ]);
  return answer === "leave" ? null : goalFieldSheet(goal, field, notes, draft.text);
}

function GoalFieldForm({ goal, field, notes, draft, finish }: FormProps) {
  const label = fieldLabel(field);
  const [text, setText] = useState(draft.text ?? fieldText(goal, field));
  const [areas, setAreas] = useState(new Set(goal.areas));
  const head = <SheetHead title={copy.goals.fields.change(label)} context={goal.title} />;

  function edit(next: string) {
    draft.text = next;
    setText(next);
  }

  if (field === "status")
    return (
      <>
        {head}
        <MenuGroups
          groups={[
            (goal.statuses ?? [goal.status]).map((id) => ({
              id,
              title: statusLabel(id),
              selected: goal.status === id,
              onClick: () => finish({ status: id }),
            })),
          ]}
        />
      </>
    );

  const wide = field === "description" || field === "why";
  const ready = field === "areas" ? areas.size > 0 : field !== "title" || text.trim() !== "";
  const patch: GoalPatch = field === "areas" ? { areas: [...areas] } : { [field]: text };
  return (
    <>
      {head}
      {field === "areas" ? (
        <GoalAreas areas={areaChoices(notes)} picked={areas} onChange={setAreas} />
      ) : (
        <TextField
          label={label}
          hideLabel
          autoFocus
          multiline={wide}
          placeholder={field === "when" ? copy.goals.fields.whenHint : undefined}
          value={text}
          onChange={edit}
          onEnter={() => ready && finish(patch)}
        />
      )}
      <SheetActions>
        <Button disabled={!ready} onClick={() => finish(patch)}>
          {copy.common.save}
        </Button>
      </SheetActions>
    </>
  );
}
