import styles from "./brain.module.css";
import { PlusIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { TimelineIllustration } from "@/components/illustration/timeline-illustration.tsx";
import { TimelineLink } from "@/components/timeline-link/timeline-link.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { useNotesState } from "@/hooks/use-notes-state.ts";
import { NotesEmptyState } from "@/components/empty-state/notes-empty-state.tsx";
import { decisionsIn } from "@/lib/notes/decisions.ts";
import { folderRows } from "@/lib/notes/folders.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";
import { folderLook } from "@/lib/notes/kinds.ts";
import { ADD_IN, type Folder } from "./folders.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { canDeleteNote, holdNote } from "@/lib/flows/notes/delete-note-flow.ts";
import { BrainItems, DecisionItems } from "./brain-items.tsx";

interface FolderItemsProps {
  folder: Folder;
  notes: StoredNote[];
  open?: string;
}

function FolderItems({ folder, notes, open }: FolderItemsProps) {
  const look = folderLook(folder);
  const isMe = folder === "me";

  function target({ path = "" }: { path?: string }) {
    const note = notes.find((n) => n.path === path);
    const hold = note && canDeleteNote(note) ? () => void holdNote(note) : undefined;
    return { href: noteHref(path), onLongPress: hold, current: path === open };
  }

  if (folder === "decisions") {
    const decisions = decisionsIn(notes);
    return (
      <DecisionItems
        items={decisions.open}
        decided={decisions.decided}
        look={look}
        target={target}
      />
    );
  }
  const rows = folderRows(notes, folder).map((row) => ({ ...row, sub: row.description }));
  if (!rows.length)
    return (
      <EmptyState
        title={copy.notes.emptyFolder}
        illustration={isMe ? <TimelineIllustration /> : undefined}
      />
    );
  return (
    <>
      {isMe && (
        <div className={styles.timeline}>
          <TimelineLink path={folder} sub={copy.ask.answersAbout} />
        </div>
      )}
      <BrainItems items={rows} look={look} target={target} />
    </>
  );
}

interface FolderViewProps {
  folder: Folder;
  open?: string;
  beside?: boolean;
}

export function FolderView({ folder, open, beside }: FolderViewProps) {
  const { notes, state, retry } = useNotesState();
  const add = ADD_IN[folder];
  const addLabel = copy.notes.addIn[folder as keyof typeof copy.notes.addIn];
  return (
    <>
      <PageHeader
        title={copy.notes.folders[folder]}
        fallback={beside ? undefined : "/brain"}
        action={
          add && (
            <Button variant="secondary" icon={PlusIcon} onClick={() => void add()}>
              {addLabel}
            </Button>
          )
        }
      />
      {state !== "ready" ? (
        <NotesEmptyState state={state} onRetry={retry} />
      ) : (
        <FolderItems folder={folder} notes={notes ?? []} open={open} />
      )}
    </>
  );
}
