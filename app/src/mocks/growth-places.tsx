import {
  ArrowsLeftRightIcon,
  ClockCounterClockwiseIcon,
  DotsThreeIcon,
} from "@phosphor-icons/react";
import { NoteIntro } from "@/components/facts/note-intro.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { Markdown } from "@/components/markdown/markdown.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { folderLook } from "@/lib/notes/kinds.ts";
import { FOLDERS } from "@/screens/brain/folders.ts";
import noteStyles from "@/screens/note/note.module.css";
import { changedPairs, GLANCE, noteOf, OTHER_COUNTS, type GrowthLens } from "./growth-data.ts";
import { GROWTH_WORDS } from "./growth-words.ts";

function onlyMe() {
  toast(GROWTH_WORDS.onlyMe);
}

export function BrainPlace({ lenses, onMe }: { lenses: GrowthLens[]; onMe: () => void }) {
  return (
    <>
      <PageHeader title={copy.nav.brain} />
      <List>
        {FOLDERS.map((folder) => (
          <ListRow
            key={folder}
            {...folderLook(folder)}
            title={copy.notes.folders[folder]}
            sub={copy.common.noteCount(folder === "me" ? lenses.length + 1 : OTHER_COUNTS[folder])}
            chevron
            onClick={folder === "me" ? onMe : onlyMe}
          />
        ))}
      </List>
    </>
  );
}

export function MePlace({
  lenses,
  onBack,
  onGlance,
  onLens,
}: {
  lenses: GrowthLens[];
  onBack: () => void;
  onGlance: () => void;
  onLens: (slug: string) => void;
}) {
  return (
    <>
      <PageHeader title={copy.notes.folders.me} onBack={onBack} />
      <List>
        {[GLANCE, ...lenses.map(noteOf)].map((note) => (
          <ListRow
            key={note.path}
            {...folderLook("me")}
            title={note.title}
            sub={note.description}
            chevron
            onClick={() => (note === GLANCE ? onGlance() : onLens(note.hash))}
          />
        ))}
      </List>
    </>
  );
}

export function GlancePlace({
  lenses,
  onBack,
  onView,
}: {
  lenses: GrowthLens[];
  onBack: () => void;
  onView: () => void;
}) {
  const count = changedPairs(lenses).length;
  return (
    <>
      <PageHeader
        onBack={onBack}
        action={<IconButton icon={DotsThreeIcon} label={copy.notes.options} onClick={onlyMe} />}
      />
      <NoteIntro note={GLANCE} notes={[]} />
      <div className={noteStyles.about}>
        <List>
          <ListRow
            icon={ArrowsLeftRightIcon}
            shape="lens"
            title={GROWTH_WORDS.view}
            sub={count ? GROWTH_WORDS.pairs(count) : GROWTH_WORDS.noPairs}
            chevron
            onClick={onView}
          />
          <ListRow
            icon={ClockCounterClockwiseIcon}
            shape="person"
            title={copy.ask.viewTimeline}
            chevron
            onClick={onlyMe}
          />
        </List>
      </div>
      <Markdown src={GLANCE.body} path={GLANCE.path} />
    </>
  );
}
