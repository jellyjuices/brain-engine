import { PlusIcon, XIcon } from "@/components/icons/phosphor/index.ts";
import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";
import { blankRow, type TargetDraft } from "@/lib/notes/target-draft.ts";
import styles from "./target-sheet.module.css";

export interface TargetFormProps {
  title: string;
  start: TargetDraft;
  onChange: (draft: TargetDraft) => void;
  onSave: (draft: TargetDraft) => void;
  onDelete?: () => void;
}

export function TargetForm({ title, start, onChange, onSave, onDelete }: TargetFormProps) {
  const [draft, setDraft] = useState(start);
  const [newest, setNewest] = useState<string>();
  const words = copy.goals.target;

  function change(next: TargetDraft) {
    setDraft(next);
    onChange(next);
  }

  function addRow() {
    const row = blankRow();
    setNewest(row.id);
    change({ ...draft, rows: [...draft.rows, row] });
  }

  function changeRow(id: string, text: string) {
    change({ ...draft, rows: draft.rows.map((row) => (row.id === id ? { ...row, text } : row)) });
  }

  function removeRow(id: string, button: HTMLElement) {
    button.parentElement?.nextElementSibling?.querySelector("button")?.focus();
    change({ ...draft, rows: draft.rows.filter((row) => row.id !== id) });
  }

  return (
    <>
      <SheetHead title={title} />
      <div className={styles.form}>
        <TextField
          label={words.name}
          autoFocus={start.was === undefined}
          enterKeyHint="next"
          value={draft.text}
          onChange={(text) => change({ ...draft, text })}
          onEnter={addRow}
        />
        {draft.rows.map((row, index) => (
          <div key={row.id} className={styles.row}>
            <TextField
              label={words.row(index + 1)}
              hideLabel
              autoFocus={row.id === newest}
              enterKeyHint="next"
              value={row.text}
              onChange={(text) => changeRow(row.id, text)}
              onEnter={addRow}
            />
            <IconButton
              icon={XIcon}
              label={words.deleteRow(index + 1)}
              onClick={(event) => removeRow(row.id, event.currentTarget)}
            />
          </div>
        ))}
        <div>
          <Button variant="ghost" size="sm" icon={PlusIcon} onClick={addRow}>
            {words.addRow}
          </Button>
        </div>
      </div>
      <SheetActions>
        {onDelete && (
          <Button variant="danger" onClick={onDelete}>
            {copy.common.delete}
          </Button>
        )}
        <Button disabled={!draft.text.trim()} onClick={() => onSave(draft)}>
          {copy.common.save}
        </Button>
      </SheetActions>
    </>
  );
}
