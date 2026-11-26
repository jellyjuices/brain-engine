import { ArrowRightIcon, TrashIcon } from "@phosphor-icons/react";
import { archiveInboxItem, openInboxItem, sortCapture } from "@/flows/inbox-flow.ts";
import { bestHome } from "@/lib/notes/home-guess.ts";
import { SwipeActions } from "@/components/swipe-actions/swipe-actions.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { inboxText } from "@/lib/notes/capture.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";

interface CaptureRowProps {
  note: StoredNote;
  notes: StoredNote[];
  serverInto?: string;
}

export function CaptureRow({ note, notes, serverInto }: CaptureRowProps) {
  const text = inboxText(note);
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
      onTap={() => void sortCapture(note, notes, serverInto)}
    >
      <ListRow
        href={noteHref(note.path)}
        title={text}
        mark={bestHome(notes, text, serverInto) ? copy.sort.hasGuess : undefined}
      />
    </SwipeActions>
  );
}
