import { Button } from "@/components/button/button.tsx";
import { Markdown } from "@/components/markdown/markdown.tsx";
import { openSheet, type Finish } from "@/components/sheet/open-sheet.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";
import styles from "./settings.module.css";

interface UpdateNotesProps {
  title: string;
  notes?: string;
  finish?: Finish<"update">;
}

function UpdateNotes({ title, notes, finish }: UpdateNotesProps) {
  return (
    <>
      <SheetHead title={title} />
      {notes && <Markdown src={notes} path="" />}
      {finish && (
        <>
          <p className={styles.hint}>{copy.settings.updateAskHint}</p>
          <SheetActions>
            <Button onClick={() => finish("update")}>{copy.settings.update}</Button>
            <Button variant="outlined" onClick={() => finish(null)}>
              {copy.settings.notNow}
            </Button>
          </SheetActions>
        </>
      )}
    </>
  );
}

export function askUpdateSheet(version: string, notes?: string): Promise<"update" | null> {
  const title = copy.settings.updateAsk(version);
  return openSheet<"update">(title, (finish) => (
    <UpdateNotes title={title} notes={notes} finish={finish} />
  ));
}

export function whatsNewSheet(version: string, notes: string): Promise<null> {
  const title = copy.settings.whatsNew(version);
  return openSheet<never>(title, () => <UpdateNotes title={title} notes={notes} />);
}
