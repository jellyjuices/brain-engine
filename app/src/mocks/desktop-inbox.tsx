import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { noteItemsOf } from "@/components/picker-sheet/picker-sheet.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { SortRunBody, type SortRunActions } from "@/components/sort-sheet/sort-run.tsx";
import { copy } from "@/content/index.ts";
import { deleteCapture, sortedInto, sortedIntoPick } from "@/flows/inbox-flow.ts";
import { useInbox } from "@/hooks/use-inbox.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { inboxText } from "@/lib/notes/capture.ts";
import { byAddedDay } from "@/lib/notes/inbox-days.ts";
import { noteHref, todayIso, type StoredNote } from "@/lib/notes/model.ts";
import { SUBJECT_TYPES } from "@/lib/notes/types.ts";
import { back, go, HOME } from "@/lib/platform/router.ts";
import { InboxPendingList } from "@/screens/inbox/inbox-pending-list.tsx";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { DesktopSplit } from "@/shell/split/desktop-split.tsx";
import { useOpenItem } from "@/shell/split/use-open-item.ts";
import { DESKTOP_WORDS } from "./desktop-words.ts";

function pathOf(note: StoredNote): string {
  return note.path;
}

function inboxHref(path: string): string {
  return `/inbox?${new URLSearchParams({ open: path })}`;
}

function actionsFor(note: StoredNote, notes: StoredNote[]): SortRunActions {
  return {
    sortToGuess: (_row, guess, when) => void sortedInto(note, guess, when),
    pick: (_row, pick, when) => void sortedIntoPick(note, notes, pick, when),
    remove: () => void deleteCapture(note),
    details: () => go(noteHref(note.path)),
  };
}

interface SortItemProps {
  note: StoredNote;
  all: StoredNote[];
  onNext: () => void;
}

function SortItem({ note, all, onNext }: SortItemProps) {
  const { split } = useDesktopLayout();
  const notes = useNotes() ?? [];
  const start = all.indexOf(note);
  return (
    <>
      {!split && <PageHeader onBack={() => back("/inbox")} />}
      <SortRunBody
        key={`${start} ${note.path}`}
        rows={all.map((one) => ({ path: one.path, text: inboxText(one) }))}
        notes={notes}
        subjects={noteItemsOf(notes, (one) => SUBJECT_TYPES.includes(one.type ?? ""))}
        actions={actionsFor(note, notes)}
        page={{ start, onNext }}
      />
    </>
  );
}

export function DesktopInbox() {
  const { params } = useRoute();
  const { split } = useDesktopLayout();
  const { rows, pending, older } = useInbox();
  const days = byAddedDay(rows, todayIso()).map(({ day, label, rows: added }) => ({
    day,
    label,
    notes: added.flatMap((row) => (row.kind === "capture" ? [row.note] : [])),
  }));
  const all = days.flatMap((day) => day.notes);
  const wanted = params.get("open");
  const open = useOpenItem(all, pathOf, wanted, "inbox");
  const picked = wanted !== null && (split || open?.path === wanted);
  const isEmpty = !all.length && !older && pending.every(({ item }) => item.kind === "voice-audio");

  function openNext() {
    const next = open && (all[all.indexOf(open) + 1] ?? all.find((note) => note !== open));
    go(next ? inboxHref(next.path) : "/inbox", true);
  }

  const list = (
    <>
      <PageHeader title={copy.nav.inbox} onBack={() => back(HOME)} />
      <InboxPendingList older={older} pending={pending} />
      {days.map(({ day, label, notes }) => (
        <section key={day}>
          <SectionHeader title={label} />
          <List>
            {notes.map((note) => (
              <ListRow
                key={note.path}
                title={inboxText(note)}
                current={picked && note === open}
                onClick={() => go(inboxHref(note.path), split && picked)}
              />
            ))}
          </List>
        </section>
      ))}
    </>
  );

  return (
    <DesktopSplit
      title={copy.nav.inbox}
      list={list}
      empty={isEmpty && <EmptyState title={DESKTOP_WORDS.inboxEmpty} />}
      item={open && <SortItem note={open} all={all} onNext={openNext} />}
      itemKey={open?.path ?? ""}
      itemLabel={copy.inbox.sortTitle}
      picked={picked}
    />
  );
}
