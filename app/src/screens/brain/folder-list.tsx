import { PageHeader } from "@/components/page-header/page-header.tsx";
import { AskButton } from "@/components/ask-button/ask-button.tsx";
import { useNotesState } from "@/hooks/use-notes-state.ts";
import { NotesEmptyState } from "@/components/empty-state/notes-empty-state.tsx";
import { decisionsIn } from "@/lib/notes/decisions.ts";
import { folderSummaries } from "@/lib/notes/folders.ts";
import { copy } from "@/content/index.ts";
import { FolderLists, FolderSkeleton, HomeLinks, type HomeTarget } from "./brain-home.tsx";
import { FOLDERS } from "./folders.ts";

function linkTo(target: HomeTarget) {
  return { href: target.startsWith("report/") ? `/${target}` : `/brain/${target}` };
}

export function FolderList() {
  const { notes, state, retry } = useNotesState();
  const header = <PageHeader title={copy.nav.brain} action={<AskButton />} />;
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
          linkTo={linkTo}
        />
      )}
      <HomeLinks linkTo={linkTo} />
    </>
  );
}
