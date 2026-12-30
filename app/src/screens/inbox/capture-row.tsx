import { ArrowRightIcon, TrashIcon } from "@/components/icons/phosphor/index.ts";
import { archiveInboxItem, openInboxItem } from "@/lib/flows/inbox/inbox-flow.ts";
import { sortInbox } from "@/lib/flows/inbox/sort-run-flow.ts";
import { bestHome } from "@/lib/notes/home-guess.ts";
import { SwipeActions } from "@/components/swipe-actions/swipe-actions.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { inboxDay } from "@/lib/notes/capture.ts";
import { isLocked, shownName } from "@/lib/notes/locks.ts";
import { longDate, noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";
import { inboxHref } from "./use-open-capture.ts";

export interface CaptureRowProps {
  note: StoredNote;
  notes: StoredNote[];
  guesses: ReadonlyMap<string, string>;
  openPath?: string;
  linked?: boolean;
  onOpen?: (note: StoredNote) => void;
}

export function CaptureRow(props: CaptureRowProps) {
  const { note, notes, guesses, openPath, linked, onOpen } = props;
  const { text, day } = inboxDay(note);
  const name = isLocked(note) ? shownName(note) : { title: text };
  const row = (
    <ListRow
      href={linked ? inboxHref(note.path) : noteHref(note.path)}
      current={note.path === openPath}
      {...name}
      sub={day && longDate(day)}
      mark={bestHome(notes, text, guesses.get(note.path)) ? copy.sort.hasGuess : undefined}
    />
  );
  if (linked) return row;
  return (
    <SwipeActions
      right={{
        label: copy.inbox.sort,
        icon: ArrowRightIcon,
        onSwipe: () => openInboxItem(note, "about"),
      }}
      left={{
        label: copy.common.delete,
        icon: TrashIcon,
        away: true,
        onSwipe: (collapse) => archiveInboxItem(note, collapse),
      }}
      onTap={() => (onOpen ? onOpen(note) : void sortInbox(note, notes, guesses))}
    >
      {row}
    </SwipeActions>
  );
}
