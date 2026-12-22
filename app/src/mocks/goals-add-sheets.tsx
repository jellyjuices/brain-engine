import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { useGoalsMock } from "./goals-context.ts";
import { newId } from "./goals-dates.ts";
import { draftLine, type MarkDraft } from "./goals-lines.ts";
import type { Goal, LineKind, TextFieldName } from "./goals-types.ts";
import { SHEET_WORDS as S } from "./goals-words.ts";
import styles from "./goals-sheet.module.css";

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

type NumberField = Exclude<keyof MarkDraft, "name">;

const FIELDS: Record<LineKind, [NumberField, string][]> = {
  step: [
    ["now", S.nowNumber],
    ["next", S.number],
    ["unit", S.reps],
  ],
  moving: [
    ["now", S.nowNumber],
    ["next", S.number],
    ["unit", S.unit],
  ],
  count: [
    ["next", S.total],
    ["unit", S.unit],
  ],
  rate: [
    ["next", S.total],
    ["unit", S.unit],
  ],
  period: [],
  see: [],
  act: [],
};

const KINDS = Object.keys(FIELDS) as LineKind[];

export function MarkSheet({ goal }: { goal: Goal }) {
  const { closeSheet, saveLine } = useGoalsMock();
  const [kind, setKind] = useState<LineKind | null>(null);
  const [draft, setDraft] = useState<MarkDraft>({ name: "", now: "", next: "", unit: "" });

  if (!kind)
    return (
      <>
        <SheetHead title={S.addMarkTitle} />
        <List variant="ghost">
          {KINDS.map((id) => (
            <ListRow
              key={id}
              title={S.kinds[id][0]}
              sub={S.kinds[id][1]}
              chevron
              onClick={() => setKind(id)}
            />
          ))}
        </List>
      </>
    );

  const line = draftLine(kind, draft);
  return (
    <>
      <SheetHead title={S.kinds[kind][0] ?? S.addMarkTitle} onBack={() => setKind(null)} />
      <TextField
        label={S.markName}
        autoFocus
        value={draft.name}
        onChange={(name) => setDraft({ ...draft, name })}
      />
      <div className={styles.fields}>
        {FIELDS[kind].map(([key, label]) => (
          <TextField
            key={key}
            label={label}
            value={draft[key]}
            onChange={(value) => setDraft({ ...draft, [key]: value })}
          />
        ))}
      </div>
      <SheetActions>
        <Button
          disabled={!line}
          onClick={() => {
            if (line) saveLine(goal.id, line.id, line);
            closeSheet();
          }}
        >
          {S.addMark}
        </Button>
      </SheetActions>
    </>
  );
}
