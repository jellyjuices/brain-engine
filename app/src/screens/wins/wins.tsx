import { PageHeader } from "@/components/page-header/page-header.tsx";
import { NotesEmptyState } from "@/components/empty-state/notes-empty-state.tsx";
import { copy } from "@/content/index.ts";
import { useNotesState } from "@/hooks/use-notes-state.ts";
import { useOutboxItems } from "@/hooks/use-outbox-items.ts";
import { addWin } from "@/lib/flows/notes/win-flow.ts";
import { winsIn } from "@/lib/notes/wins.ts";
import { AddWinButton, WinList } from "./win-list.tsx";

export function WinsScreen({ beside }: { beside?: boolean }) {
  const { notes, state, retry } = useNotesState();
  const wins = winsIn(notes ?? [], useOutboxItems());
  return (
    <>
      <PageHeader
        title={copy.notes.wins.title}
        fallback={beside ? undefined : "/brain"}
        action={<AddWinButton onAdd={() => void addWin()} />}
      />
      {state !== "ready" && !wins.length ? (
        <NotesEmptyState state={state} onRetry={retry} />
      ) : (
        <WinList wins={wins} />
      )}
    </>
  );
}
