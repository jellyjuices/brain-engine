import { AskButton } from "@/components/ask-button/ask-button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import type { FolderSummary } from "@/lib/notes/folders.ts";
import {
  FolderLists,
  FolderSkeleton,
  HomeLinks,
  type HomeTarget,
} from "@/screens/brain/brain-home.tsx";
import { FOLDERS } from "@/screens/brain/folders.ts";
import { BRAIN_WORDS, type BrainSample, type BrainView } from "./brain-tab-data.ts";
import { STATE_WORDS } from "./brain-tab-states-data.ts";

type OpenView = (view: BrainView) => void;

const REPORTS: Partial<Record<HomeTarget, string>> = {
  "report/today": copy.report.today,
  "report/weekly": copy.report.weekly,
};

function summariesOf({ folders }: BrainSample): FolderSummary[] {
  return FOLDERS.map((folder) => ({
    folder,
    count: folders[folder].length,
    open: folders[folder].reduce((sum, item) => sum + (item.open ?? 0), 0),
  }));
}

export function BrainHeader({ offline }: { offline?: boolean }) {
  return (
    <PageHeader
      title={copy.nav.brain}
      action={<AskButton offlineLabel={offline ? STATE_WORDS.offline : undefined} />}
    />
  );
}

export function BrainHome({
  sample,
  offline,
  openView,
  onOpen,
}: {
  sample: BrainSample | null;
  offline?: boolean;
  openView?: BrainView;
  onOpen: OpenView;
}) {
  function linkTo(target: HomeTarget) {
    const report = REPORTS[target];
    if (report) return { onClick: () => toast(BRAIN_WORDS.opens(report)) };
    const view = target as BrainView;
    return { current: openView === view, onClick: () => onOpen(view) };
  }

  return (
    <>
      <BrainHeader offline={offline} />
      {sample ? (
        <FolderLists
          summaries={summariesOf(sample)}
          openDecisions={sample.folders.decisions.length}
          wins={sample.wins.length}
          linkTo={linkTo}
        />
      ) : (
        <FolderSkeleton />
      )}
      <HomeLinks linkTo={linkTo} />
    </>
  );
}
