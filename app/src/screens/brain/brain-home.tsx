import {
  BoxArrowDownIcon,
  CalendarCheckIcon,
  CalendarDotsIcon,
} from "@/components/icons/phosphor/index.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { SkeletonList } from "@/components/skeleton-list/skeleton-list.tsx";
import { copy } from "@/content/index.ts";
import type { FolderSummary } from "@/lib/notes/folders.ts";
import { folderLook } from "@/lib/notes/kinds.ts";
import { WINS_LOOK } from "@/screens/wins/wins-look.ts";
import styles from "./brain.module.css";
import { FIRST_FOLDERS, OTHER_FOLDERS, type Folder } from "./folders.ts";
import { OpenCountChip } from "./open-count-chip.tsx";

export type HomeTarget = Folder | "wins" | "archive" | "report/today" | "report/weekly";

export interface HomeLink {
  href?: string;
  onClick?: () => void;
  current?: boolean;
}

export type LinkTo = (target: HomeTarget) => HomeLink;

export interface FolderListsProps {
  summaries: FolderSummary[];
  openDecisions: number;
  wins: number;
  linkTo: LinkTo;
}

function noteCount(count: number): string {
  return count === 1 ? copy.common.oneNote : copy.common.noteCount(count);
}

export function FolderLists({ summaries, openDecisions, wins, linkTo }: FolderListsProps) {
  function row(folder: Folder) {
    const { count = 0, open = 0 } = summaries.find((one) => one.folder === folder) ?? {};
    return (
      <ListRow
        key={folder}
        {...folderLook(folder)}
        {...linkTo(folder)}
        title={copy.notes.folders[folder]}
        sub={noteCount(count)}
        end={<OpenCountChip open={open} />}
        chevron
      />
    );
  }

  return (
    <>
      <List>{FIRST_FOLDERS.map(row)}</List>
      <SectionHeader title={copy.notes.more} />
      <List>
        <ListRow
          {...folderLook("decisions")}
          {...linkTo("decisions")}
          title={copy.notes.folders.decisions}
          sub={copy.notes.openDecisions(openDecisions)}
          chevron
        />
        <ListRow
          {...WINS_LOOK}
          {...linkTo("wins")}
          title={copy.notes.wins.title}
          sub={copy.notes.wins.count(wins)}
          chevron
        />
        {OTHER_FOLDERS.map(row)}
      </List>
    </>
  );
}

function shapeOf(folder: Folder) {
  return folderLook(folder).shape;
}

export function FolderSkeleton() {
  return (
    <>
      <SkeletonList
        shapes={FIRST_FOLDERS.map(shapeOf)}
        label={copy.states.loading(copy.states.yourNotes)}
      />
      <SectionHeader title={copy.notes.more} />
      <SkeletonList
        shapes={[shapeOf("decisions"), WINS_LOOK.shape, ...OTHER_FOLDERS.map(shapeOf)]}
      />
    </>
  );
}

export function HomeLinks({ linkTo }: { linkTo: LinkTo }) {
  return (
    <>
      <SectionHeader title={copy.report.title} />
      <List>
        <ListRow
          {...linkTo("report/today")}
          icon={CalendarCheckIcon}
          title={copy.report.today}
          sub={copy.report.todayHint}
          chevron
        />
        <ListRow
          {...linkTo("report/weekly")}
          icon={CalendarDotsIcon}
          title={copy.report.weekly}
          sub={copy.report.weeklyHint}
          chevron
        />
      </List>
      <div className={styles.archive}>
        <List>
          <ListRow
            {...linkTo("archive")}
            icon={BoxArrowDownIcon}
            title={copy.notes.archive}
            sub={copy.notes.archiveHint}
            chevron
          />
        </List>
      </div>
    </>
  );
}
