import { PageHeader } from "@/components/page-header/page-header.tsx";
import { AskButton } from "@/components/ask-button/ask-button.tsx";
import { useNotesState } from "@/hooks/use-notes-state.ts";
import { useOutboxItems } from "@/hooks/use-outbox-items.ts";
import { winsIn } from "@/lib/notes/wins.ts";
import { NotesEmptyState } from "@/components/empty-state/notes-empty-state.tsx";
import { decisionsIn } from "@/lib/notes/decisions.ts";
import { folderSummaries } from "@/lib/notes/folders.ts";
import { copy } from "@/content/index.ts";
import { FolderLists, FolderSkeleton, HomeLinks, type HomeTarget } from "./brain-home.tsx";
import { FOLDERS, type BrainView } from "./folders.ts";

export function FolderList({ open, headerOnly }: { open?: BrainView; headerOnly?: boolean }) {
  const { notes, state, retry } = useNotesState();
  const waiting = useOutboxItems();
  const header = <PageHeader title={copy.nav.brain} action={<AskButton />} />;
  function linkTo(target: HomeTarget) {
    const href = target.startsWith("report/") ? `/${target}` : `/brain/${target}`;
    return { href, current: target === open };
  }
  if (headerOnly) return header;
  if (state === "offline" || state === "error")
    return (
      <>
        {header}
        <NotesEmptyState state={state} onRetry={retry} />
      </>
    );
  return (
    <>
      {header}
      {state === "loading" ? (
        <FolderSkeleton />
      ) : (
        <FolderLists
          summaries={folderSummaries(notes ?? [], FOLDERS)}
          openDecisions={decisionsIn(notes ?? []).open.length}
          wins={winsIn(notes ?? [], waiting).length}
          linkTo={linkTo}
        />
      )}
      <HomeLinks linkTo={linkTo} />
    </>
  );
}
