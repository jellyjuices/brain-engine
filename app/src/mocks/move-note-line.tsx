import { useEffect, useState } from "react";
import { ListRow } from "@/components/list/list-row.tsx";
import { List } from "@/components/list/list.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { clip } from "@/lib/notes/capture.ts";
import type { FiledLine } from "@/lib/notes/filed-line.ts";
import { typeLook, typeWord } from "@/lib/notes/kinds.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { subscribeRoute } from "@/lib/platform/router.ts";
import { DesktopSplit } from "@/shell/split/desktop-split.tsx";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { lineMoved, lineRemoved } from "./move-note-line-change.ts";
import { MOVE_LINE_NOTES, MOVE_LINE_START } from "./move-note-line-data.ts";
import { MoveLinePage } from "./move-note-line-page.tsx";
import { lineSheet } from "./move-note-line-sheet.tsx";
import { MOVE_LINE_WORDS } from "./move-note-line-words.ts";
import styles from "./move-note-line.module.css";

function shownAs(into: StoredNote, notes: StoredNote[]): string {
  const twin = notes.some((one) => one.path !== into.path && one.title === into.title);
  return twin ? MOVE_LINE_WORDS.sameName(into.title, typeWord(into.type) ?? "") : into.title;
}

export function MoveNoteLine({ offline, canAdd }: { offline: boolean; canAdd: boolean }) {
  const [notes, setNotes] = useState(MOVE_LINE_NOTES);
  const [open, setOpen] = useState<string | null>(MOVE_LINE_START);
  const { split } = useDesktopLayout();
  const note = notes.find((one) => one.path === open);

  useEffect(
    () =>
      subscribeRoute(() => {
        const hit = notes.find((one) => noteHref(one.path) === location.pathname);
        if (hit) setOpen(hit.path);
      }),
    [notes],
  );

  function change(next: StoredNote[], message: string, tone?: "deleted", href?: string) {
    const before = notes;
    setNotes(next);
    toast(offline ? copy.toast.changeOffline(message) : message, {
      ms: 6000,
      tone: offline ? "offline" : tone,
      href,
      action: {
        label: copy.common.undo,
        onClick: () => {
          setNotes(before);
          toast(copy.toast.undone);
        },
      },
    });
  }

  function remove(from: StoredNote, line: FiledLine) {
    change(
      lineRemoved(notes, from.path, line.line),
      copy.toast.changeDeleted(clip(line.text)),
      "deleted",
    );
  }

  async function openLine(from: StoredNote, line: FiledLine) {
    const choice = await lineSheet({ note: from, notes, line, canAdd });
    if (!choice) return;
    if (choice.kind === "edit") return toast(MOVE_LINE_WORDS.editor);
    if (choice.kind === "delete") return remove(from, line);
    const next = lineMoved(notes, from.path, line.line, choice.into);
    change(
      next,
      copy.line.moved(shownAs(choice.into, next)),
      undefined,
      noteHref(choice.into.path),
    );
  }

  const list = (
    <>
      <PageHeader title={MOVE_LINE_WORDS.subjects} />
      <List>
        {notes.map((one) => (
          <ListRow
            key={one.path}
            {...typeLook(one.type)}
            title={one.title}
            sub={one.type}
            current={split && one.path === open}
            chevron
            onClick={() => setOpen(one.path)}
          />
        ))}
      </List>
    </>
  );

  return (
    <div className={styles.stage}>
      <DesktopSplit
        title={MOVE_LINE_WORDS.subjects}
        list={list}
        item={
          note && (
            <MoveLinePage
              key={note.path}
              note={note}
              onBack={split ? undefined : () => setOpen(null)}
              onOpenLine={(line) => void openLine(note, line)}
              onDeleteLine={(line) => remove(note, line)}
            />
          )
        }
        itemKey={open ?? ""}
        itemLabel={note?.title ?? copy.common.note}
        picked={!!note}
      />
    </div>
  );
}
