import { useState } from "react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import { todoTitle } from "@/lib/notes/todo-title.ts";
import { EDITOR_WORDS, type EditorSample, type SheetDraft } from "./editor-data.ts";
import { editSheet } from "./editor-edit-sheet.tsx";
import styles from "./editor-mock.module.css";

export function EditorSheetE2({ sample }: { sample: EditorSample }) {
  const [saved, setSaved] = useState<SheetDraft>({
    title: sample.title,
    text: sample.body,
    values: sample.values,
  });

  async function edit() {
    const next = await editSheet(sample, saved);
    if (!next) return;
    setSaved(next);
    toast(EDITOR_WORDS.saved(todoTitle(next.title)));
  }

  return (
    <>
      <p className={styles.note}>{EDITOR_WORDS.opensFrom}</p>
      <List label={sample.kindLabel}>
        <ListRow
          {...kindLook(sample.shape)}
          title={todoTitle(saved.title)}
          sub={sample.kindLabel}
          chevron
          onClick={() => void edit()}
        />
      </List>
    </>
  );
}
