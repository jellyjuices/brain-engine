import { Button } from "@/components/button/button.tsx";
import { Markdown } from "@/components/markdown/markdown.tsx";
import { Sheet } from "@/components/sheet/sheet.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";
import { NEW_VERSION, RELEASE_NOTES } from "./update-data.ts";
import styles from "./update-mock.module.css";
import { UPDATE_WORDS as W } from "./update-words.ts";
import type { UpdateMockState } from "./use-update-mock.ts";

export function UpdateNotesSheet({ state }: { state: UpdateMockState }) {
  const asks = state.view === "ready";
  const title = asks ? W.askTitle(NEW_VERSION) : W.whatsNew(NEW_VERSION);
  return (
    <Sheet
      open={state.notesOpen}
      title={title}
      hideTitle
      closeLabel={copy.common.close}
      onOpenChange={state.setNotesOpen}
    >
      <SheetHead title={title} />
      <Markdown src={RELEASE_NOTES} path="" />
      {asks && <p className={styles.hint}>{W.askHint}</p>}
      {asks && (
        <SheetActions>
          <Button onClick={state.update}>{W.update}</Button>
          <Button variant="outlined" onClick={() => state.setNotesOpen(false)}>
            {W.notNow}
          </Button>
        </SheetActions>
      )}
    </Sheet>
  );
}
