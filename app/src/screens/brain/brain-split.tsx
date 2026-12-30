import { PlusIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { copy } from "@/content/index.ts";
import { useNotesState } from "@/hooks/use-notes-state.ts";
import { useOutboxItems } from "@/hooks/use-outbox-items.ts";
import { winsIn } from "@/lib/notes/wins.ts";
import { go } from "@/lib/platform/router.ts";
import { DesktopSplit } from "@/shell/split/desktop-split.tsx";
import { FolderList } from "./folder-list.tsx";
import { FolderPane, viewTitle } from "./folder-pane.tsx";
import { FIRST_FOLDERS, type BrainView } from "./folders.ts";

export function BrainSplit({ view }: { view?: BrainView }) {
  const { notes, state } = useNotesState();
  const wins = winsIn(notes ?? [], useOutboxItems());
  const shown = view ?? FIRST_FOLDERS[0]!;
  const isReady = state === "ready";
  const isEmpty = !view && isReady && !notes?.length && !wins.length;

  return (
    <DesktopSplit
      title={copy.nav.brain}
      list={<FolderList open={view} headerOnly={isEmpty} />}
      empty={
        isEmpty && (
          <EmptyState
            {...copy.notes.brainEmpty}
            action={
              <Button icon={PlusIcon} onClick={() => go("/build/person")}>
                {copy.notes.addIn.people}
              </Button>
            }
          />
        )
      }
      item={isReady ? <FolderPane key={shown} view={shown} beside /> : undefined}
      itemKey={shown}
      itemLabel={viewTitle(shown)}
      picked={view !== undefined}
    />
  );
}
