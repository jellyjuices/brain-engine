import { copy } from "@/content/index.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { areasOf } from "@/lib/notes/goals.ts";
import { shownName } from "@/lib/notes/locks.ts";
import { NoteRead } from "@/screens/note/note-read.tsx";
import { DesktopSplit } from "@/shell/split/desktop-split.tsx";
import { FolderPane } from "./folder-pane.tsx";
import type { BrainView } from "./folders.ts";

export interface NoteSplitProps {
  folder: BrainView;
  path: string;
  editing: boolean;
}

export function NoteSplit({ folder, path, editing }: NoteSplitProps) {
  const note = useNotes()?.find((one) => one.path === path);
  return (
    <DesktopSplit
      title={copy.nav.brain}
      list={<FolderPane view={folder} open={path} />}
      item={<NoteRead key={path} path={path} editing={editing} />}
      itemKey={editing ? `${path}?edit` : path}
      itemLabel={note ? shownName(note).title : copy.common.note}
      picked
      areas={note && areasOf(note)}
    />
  );
}
