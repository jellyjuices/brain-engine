import { useState } from "react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { leaveUnsaved } from "@/components/sheet/leave-sheet.ts";
import { Sheet } from "@/components/sheet/sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import { plainText } from "@/lib/notes/search.ts";
import { EDITOR_WORDS, type EditorSample } from "./editor-data.ts";
import { SheetForm, type SheetDraft } from "./editor-sheet-form.tsx";
import styles from "./editor-mock.module.css";

export function EditorSheetE2({ sample }: { sample: EditorSample }) {
  const [open, setOpen] = useState(true);
  const [saved, setSaved] = useState<SheetDraft>({
    text: `${sample.title}\n\n${sample.body}`,
    values: sample.values,
  });
  const [draft, setDraft] = useState(saved);
  const title = titleOf(saved) || sample.title;

  function titleOf(from: SheetDraft) {
    return plainText(from.text.split("\n")[0] ?? "").trim();
  }

  async function close() {
    setOpen(false);
    if (draft === saved) return;
    if (await leaveUnsaved(EDITOR_WORDS.the(sample.kindLabel))) setDraft(saved);
    else setOpen(true);
  }

  function save() {
    setSaved(draft);
    setOpen(false);
    toast(EDITOR_WORDS.saved(titleOf(draft) || title));
  }

  return (
    <>
      <p className={styles.note}>{EDITOR_WORDS.opensFrom}</p>
      <List label={sample.kindLabel}>
        <ListRow
          {...kindLook(sample.shape)}
          title={title}
          sub={sample.kindLabel}
          chevron
          onClick={() => setOpen(true)}
        />
      </List>
      <Sheet
        open={open}
        onOpenChange={(next) => next || void close()}
        title={title}
        hideTitle
        closeLabel={copy.common.close}
      >
        <SheetForm
          sample={sample}
          title={title}
          draft={draft}
          onChange={(change) => setDraft((now) => ({ ...now, ...change }))}
          onSave={save}
        />
      </Sheet>
    </>
  );
}
