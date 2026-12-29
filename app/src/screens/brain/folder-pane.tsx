import { copy } from "@/content/index.ts";
import { WinsScreen } from "@/screens/wins/wins.tsx";
import { ArchiveView } from "./archive-view.tsx";
import { FolderView } from "./folder-view.tsx";
import type { BrainView } from "./folders.ts";

export function viewTitle(view: BrainView): string {
  if (view === "wins") return copy.notes.wins.title;
  return view === "archive" ? copy.notes.archive : copy.notes.folders[view];
}

export interface FolderPaneProps {
  view: BrainView;
  open?: string;
  beside?: boolean;
}

export function FolderPane({ view, open, beside }: FolderPaneProps) {
  if (view === "wins") return <WinsScreen beside={beside} />;
  if (view === "archive") return <ArchiveView open={open} beside={beside} />;
  return <FolderView folder={view} open={open} beside={beside} />;
}
