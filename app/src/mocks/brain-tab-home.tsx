import { ArchiveIcon, CalendarCheckIcon, CalendarDotsIcon } from "@phosphor-icons/react";
import { AskButton } from "@/components/ask-button/ask-button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { SkeletonList } from "@/components/skeleton-list/skeleton-list.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import type { KindName } from "@/lib/notes/kinds.ts";
import styles from "@/screens/brain/brain.module.css";
import { OpenCountChip } from "@/screens/brain/open-count-chip.tsx";
import {
  BRAIN_WORDS,
  brainLook,
  brainTitle,
  FIRST_FOLDERS,
  OTHER_FOLDERS,
  WINS_LOOK,
  type BrainFolder,
  type BrainSample,
  type BrainView,
} from "./brain-tab-data.ts";
import { STATE_WORDS } from "./brain-tab-states-data.ts";

type OpenView = (view: BrainView) => void;

function noteCount(count: number): string {
  return count === 1 ? copy.common.oneNote : copy.common.noteCount(count);
}

function shapeOf(folder: BrainFolder): KindName {
  return brainLook(folder).shape;
}

function FolderRow({
  folder,
  sample,
  current,
  onOpen,
}: {
  folder: BrainFolder;
  sample: BrainSample;
  current: boolean;
  onOpen: OpenView;
}) {
  const items = sample.folders[folder];
  const open = items.reduce((sum, item) => sum + (item.open ?? 0), 0);
  return (
    <ListRow
      {...brainLook(folder)}
      title={brainTitle(folder)}
      sub={noteCount(items.length)}
      end={<OpenCountChip open={open} />}
      chevron
      current={current}
      onClick={() => onOpen(folder)}
    />
  );
}

function FolderLists({
  sample,
  openView,
  onOpen,
}: {
  sample: BrainSample;
  openView?: BrainView;
  onOpen: OpenView;
}) {
  function row(folder: BrainFolder) {
    const current = folder === openView;
    return (
      <FolderRow key={folder} folder={folder} sample={sample} current={current} onOpen={onOpen} />
    );
  }

  return (
    <>
      <List>{FIRST_FOLDERS.map(row)}</List>
      <SectionHeader title={copy.notes.more} />
      <List>
        <ListRow
          {...brainLook("decisions")}
          title={BRAIN_WORDS.decisions}
          sub={BRAIN_WORDS.openDecisions(sample.folders.decisions.length)}
          chevron
          current={openView === "decisions"}
          onClick={() => onOpen("decisions")}
        />
        <ListRow
          {...WINS_LOOK}
          title={BRAIN_WORDS.wins}
          sub={BRAIN_WORDS.winCount(sample.wins.length)}
          chevron
          current={openView === "wins"}
          onClick={() => onOpen("wins")}
        />
        {OTHER_FOLDERS.map(row)}
      </List>
    </>
  );
}

function FolderSkeleton() {
  return (
    <>
      <SkeletonList shapes={FIRST_FOLDERS.map(shapeOf)} label={STATE_WORDS.loading} />
      <SectionHeader title={copy.notes.more} />
      <SkeletonList
        shapes={[shapeOf("decisions"), WINS_LOOK.shape, ...OTHER_FOLDERS.map(shapeOf)]}
      />
    </>
  );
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
  return (
    <>
      <BrainHeader offline={offline} />
      {sample ? (
        <FolderLists sample={sample} openView={openView} onOpen={onOpen} />
      ) : (
        <FolderSkeleton />
      )}
      <SectionHeader title={copy.report.title} />
      <List>
        <ListRow
          icon={CalendarCheckIcon}
          title={copy.report.today}
          sub={copy.report.todayHint}
          chevron
          onClick={() => toast(BRAIN_WORDS.opens(copy.report.today))}
        />
        <ListRow
          icon={CalendarDotsIcon}
          title={copy.report.weekly}
          sub={copy.report.weeklyHint}
          chevron
          onClick={() => toast(BRAIN_WORDS.opens(copy.report.weekly))}
        />
      </List>
      <div className={styles.archive}>
        <List>
          <ListRow
            icon={ArchiveIcon}
            title={copy.notes.archive}
            sub={copy.notes.archiveHint}
            chevron
            current={openView === "archive"}
            onClick={() => onOpen("archive")}
          />
        </List>
      </div>
    </>
  );
}
