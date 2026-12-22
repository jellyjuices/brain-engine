import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { useGoalsMock } from "./goals-context.ts";
import { newId } from "./goals-dates.ts";
import type { Goal, TextFieldName } from "./goals-types.ts";
import { SHEET_WORDS as S } from "./goals-words.ts";

export function TextSheet({ field, goal }: { field: TextFieldName; goal?: Goal }) {
  const { addGoal, change, closeSheet } = useGoalsMock();
  const [text, setText] = useState(field === "why" ? (goal?.why ?? "") : "");
  const words = S.text[field];
  const typed = text.trim();

  function save() {
    if (!typed) return;
    closeSheet();
    if (field === "goal") addGoal(typed);
    else if (goal)
      change(goal.id, (old) =>
        field === "why"
          ? { ...old, why: typed }
          : { ...old, todos: [...old.todos, { id: newId(), text: typed }] },
      );
  }

  return (
    <>
      <SheetHead title={words.title} />
      <TextField
        label={words.label}
        multiline={field === "why"}
        autoFocus
        value={text}
        onChange={setText}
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
