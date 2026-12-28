import { useState } from "react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { kindLook } from "@/lib/notes/kinds.ts";
import { todoTitle } from "@/lib/notes/todo-title.ts";
import { EDITOR_WORDS, type EditorSample, type SheetDraft } from "./editor-data.ts";
import { editSample } from "./editor-edit-sheet.tsx";
import styles from "./editor-mock.module.css";

export function EditorSheetE2({ sample }: { sample: EditorSample }) {
  const [saved, setSaved] = useState<SheetDraft>({
    title: sample.title,
    text: sample.body,
    values: sample.values,
  });

  return (
    <>
      <p className={styles.note}>{EDITOR_WORDS.opensFrom}</p>
      <List label={sample.kindLabel}>
        <ListRow
          {...kindLook(sample.shape)}
          title={todoTitle(saved.title)}
          sub={sample.kindLabel}
          chevron
          onClick={() => void editSample(sample, saved, setSaved)}
        />
      </List>
    </>
  );
}
