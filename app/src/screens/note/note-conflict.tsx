import styles from "./note.module.css";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { Button } from "@/components/button/button.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { typeWord } from "@/lib/notes/kinds.ts";
import { longDate, type StoredNote } from "@/lib/notes/model.ts";
import { back } from "@/lib/platform/router.ts";
import { keepMacCopy, keepMine, type Conflict } from "@/lib/sync/conflict.ts";
import { flush } from "@/lib/sync/outbox.ts";
import { syncNow } from "@/lib/sync/sync.ts";
import { queueEdit } from "@/lib/sync/edit-send.ts";
import { VersionCopy } from "./version-copy.tsx";
import { copy } from "@/content/index.ts";

export function NoteConflict({
  note,
  conflict,
  onBack = () => back(),
}: {
  note: StoredNote;
  conflict: Conflict;
  onBack?: () => void;
}) {
  async function keep(mine: boolean) {
    if (mine) {
      const send = await keepMine(note.path);
      if (send) await queueEdit(note.path, send.body, send.base);
      void flush().then(() => syncNow());
      toast(copy.toast.keptYours);
    } else {
      const choice = await confirmSheet(copy.notes.keepServerTitle, copy.notes.keepServerBody, [
        { id: "mac", label: copy.notes.keepServerGo, variant: "danger" },
        { id: "back", label: copy.common.cancel, variant: "outlined" },
      ]);
      if (choice !== "mac") return;
      await keepMacCopy(note.path);
      toast(copy.toast.keptServer);
    }
  }
  const modified = conflict.current.modified;
  return (
    <>
      <PageHeader title={copy.notes.conflictTitle} kicker={typeWord(note.type)} onBack={onBack} />
      <p className={styles.lede}>{copy.notes.editConflict}</p>
      <VersionCopy
        label={copy.notes.serverVersion}
        text={conflict.current.body}
        sub={modified ? longDate(modified) : undefined}
      />
      <VersionCopy label={copy.notes.yourVersion} text={conflict.mine} />
      <div className={styles.versionButtons}>
        <Button variant="outlined" block onClick={() => void keep(false)}>
          {copy.notes.keepServer}
        </Button>
        <Button block onClick={() => void keep(true)}>
          {copy.notes.keepYours}
        </Button>
      </div>
    </>
  );
}
