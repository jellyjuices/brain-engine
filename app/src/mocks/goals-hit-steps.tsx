import { PlusIcon, XIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { blankRow, lineFrom, type LineDraft } from "./goals-lines.ts";
import type { Line } from "./goals-types.ts";
import { SHEET_WORDS as S } from "./goals-words.ts";
import styles from "./goals-sheet.module.css";

function useLineDraft(line?: Line) {
  const [draft, setDraft] = useState<LineDraft>(() => ({
    name: line?.name ?? "",
    rows: line?.rows ?? [],
  }));
  const [newest, setNewest] = useState<string>();

  return {
    draft,
    newest,
    rename: (name: string) => setDraft((old) => ({ ...old, name })),
    addRow: () => {
      const row = blankRow();
      setNewest(row.id);
      setDraft((old) => ({ ...old, rows: [...old.rows, row] }));
    },
    changeRow: (id: string, text: string) =>
      setDraft((old) => ({
        ...old,
        rows: old.rows.map((row) => (row.id === id ? { ...row, text } : row)),
      })),
    removeRow: (id: string) =>
      setDraft((old) => ({ ...old, rows: old.rows.filter((row) => row.id !== id) })),
  };
}

export interface LineFormProps {
  title: string;
  line?: Line;
  onSave: (line: Line) => void;
}

export function LineForm({ title, line, onSave }: LineFormProps) {
  const { draft, newest, rename, addRow, changeRow, removeRow } = useLineDraft(line);
  return (
    <>
      <SheetHead title={title} />
      <div className={styles.form}>
        <TextField label={S.name} value={draft.name} onChange={rename} onEnter={addRow} />
        {draft.rows.map((row, index) => (
          <div key={row.id} className={styles.formRow}>
            <TextField
              label={S.row(index + 1)}
              hideLabel
              autoFocus={row.id === newest}
              enterKeyHint="next"
              value={row.text}
              onChange={(text) => changeRow(row.id, text)}
              onEnter={addRow}
            />
            <IconButton
              icon={XIcon}
              label={S.removeRow(index + 1)}
              onClick={() => removeRow(row.id)}
            />
          </div>
        ))}
        <div>
          <Button variant="ghost" size="sm" icon={PlusIcon} onClick={addRow}>
            {S.addRow}
          </Button>
        </div>
      </div>
      <SheetActions>
        <Button disabled={!draft.name.trim()} onClick={() => onSave(lineFrom(draft, line?.id))}>
          {S.save}
        </Button>
      </SheetActions>
    </>
  );
}
