import { useRoute } from "@/hooks/use-route.ts";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { BrainSplit } from "./brain-split.tsx";
import { FolderList } from "./folder-list.tsx";
import { FolderPane } from "./folder-pane.tsx";
import { isBrainView } from "./folders.ts";

export function BrainScreen() {
  const { rest } = useRoute();
  const { split } = useDesktopLayout();
  const view = isBrainView(rest) ? rest : undefined;
  if (split) return <BrainSplit view={view} />;
  return view ? <FolderPane view={view} /> : <FolderList />;
}
