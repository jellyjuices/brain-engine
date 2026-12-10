import { ArrowRightIcon, TrashIcon } from "@phosphor-icons/react";
import { archiveInboxItem, openInboxItem } from "@/flows/inbox-flow.ts";
import { sortInbox } from "@/flows/sort-run-flow.ts";
import { bestHome } from "@/lib/notes/home-guess.ts";
import { SwipeActions } from "@/components/swipe-actions/swipe-actions.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { inboxDay } from "@/lib/notes/capture.ts";
import { longDate, noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";

interface CaptureRowProps {
  note: StoredNote;
  notes: StoredNote[];
  guesses: ReadonlyMap<string, string>;
}

export function CaptureRow({ note, notes, guesses }: CaptureRowProps) {
  const { text, day } = inboxDay(note);
  return (
    <SwipeActions
      right={{
        label: copy.inbox.sort,
        icon: ArrowRightIcon,
        onSwipe: () => openInboxItem(note, "about"),
      }}
      left={{
        label: copy.inbox.archive,
        icon: TrashIcon,
        away: true,
        onSwipe: (collapse) => archiveInboxItem(note, collapse),
      }}
      onTap={() => void sortInbox(note, notes, guesses)}
    >
      <ListRow
        href={noteHref(note.path)}
        title={text}
        sub={day && longDate(day)}
        mark={bestHome(notes, text, guesses.get(note.path)) ? copy.sort.hasGuess : undefined}
      />
    </SwipeActions>
  );
}
