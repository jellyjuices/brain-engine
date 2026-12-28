import { PageHeader } from "@/components/page-header/page-header.tsx";
import { noteItemsOf } from "@/components/picker-sheet/picker-sheet.tsx";
import { SortRunBody, type SortRunActions } from "@/components/sort-sheet/sort-run.tsx";
import { deleteCapture, sortedInto, sortedIntoPick } from "@/lib/flows/inbox/inbox-flow.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { inboxText } from "@/lib/notes/capture.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { SUBJECT_TYPES } from "@/lib/notes/types.ts";
import { back, go } from "@/lib/platform/router.ts";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";

function actionsFor(note: StoredNote, notes: StoredNote[]): SortRunActions {
  return {
    sortToGuess: (_row, guess, when) => void sortedInto(note, guess, when),
    pick: (_row, pick, when) => void sortedIntoPick(note, notes, pick, when),
    remove: () => void deleteCapture(note),
    details: () => go(noteHref(note.path)),
  };
}

export interface SortItemProps {
  note: StoredNote;
  captures: StoredNote[];
  guesses: ReadonlyMap<string, string>;
  onNext: () => void;
}

export function SortItem({ note, captures, guesses, onNext }: SortItemProps) {
  const { split } = useDesktopLayout();
  const notes = useNotes() ?? [];
  return (
    <>
      {!split && <PageHeader onBack={() => back("/inbox")} />}
      <SortRunBody
        key={note.path}
        rows={captures.map((one) => ({
          path: one.path,
          text: inboxText(one),
          serverInto: guesses.get(one.path),
        }))}
        notes={notes}
        subjects={noteItemsOf(notes, (one) => SUBJECT_TYPES.includes(one.type ?? ""))}
        actions={actionsFor(note, notes)}
        page={{ start: captures.indexOf(note), onNext }}
      />
    </>
  );
}
