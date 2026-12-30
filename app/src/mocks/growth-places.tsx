import { ClockCounterClockwiseIcon, DotsThreeIcon } from "@/components/icons/phosphor/index.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { NoteIntro } from "@/components/facts/note-intro.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { TimelineIllustration } from "@/components/illustration/timeline-illustration.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { Markdown } from "@/components/markdown/markdown.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { folderLook } from "@/lib/notes/kinds.ts";
import { FOLDERS } from "@/screens/brain/folders.ts";
import noteStyles from "@/screens/note/note.module.css";
import { GLANCE, noteOf, OTHER_COUNTS, type GrowthLens } from "./growth-data.ts";
import { GROWTH_WORDS } from "./growth-words.ts";

interface MeNotesProps {
  lenses: GrowthLens[];
  hasGlance: boolean;
}

function onlyMe() {
  toast(GROWTH_WORDS.onlyMe);
}

function meNotes({ lenses, hasGlance }: MeNotesProps) {
  return [...(hasGlance ? [GLANCE] : []), ...lenses.map(noteOf)];
}

export function BrainPlace({ onMe, ...me }: MeNotesProps & { onMe: () => void }) {
  const mine = meNotes(me).length;
  return (
    <>
      <PageHeader title={copy.nav.brain} />
      <List>
        {FOLDERS.map((folder) => (
          <ListRow
            key={folder}
            {...folderLook(folder)}
            title={copy.notes.folders[folder]}
            sub={copy.common.noteCount(folder === "me" ? mine : OTHER_COUNTS[folder])}
            chevron
            onClick={folder === "me" ? onMe : onlyMe}
          />
        ))}
      </List>
    </>
  );
}

export function MePlace({
  onBack,
  onTimeline,
  onGlance,
  onLens,
  ...me
}: MeNotesProps & {
  onBack: () => void;
  onTimeline: () => void;
  onGlance: () => void;
  onLens: (slug: string) => void;
}) {
  const notes = meNotes(me);
  return (
    <>
      <PageHeader title={copy.notes.folders.me} onBack={onBack} />
      {notes.length === 0 ? (
        <EmptyState title={copy.notes.emptyFolder} illustration={<TimelineIllustration />} />
      ) : (
        <>
          <div className={noteStyles.about}>
            <List>
              <ListRow
                icon={ClockCounterClockwiseIcon}
                shape="person"
                title={copy.ask.openTimeline}
                sub={copy.ask.answersAbout}
                chevron
                onClick={onTimeline}
              />
            </List>
          </div>
          <List>
            {notes.map((note) => (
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
      )}
    </>
  );
}

export function GlancePlace({ onBack }: { onBack: () => void }) {
  return (
    <>
      <PageHeader
        onBack={onBack}
        action={<IconButton icon={DotsThreeIcon} label={copy.notes.options} onClick={onlyMe} />}
      />
      <NoteIntro note={GLANCE} notes={[]} />
      <Markdown src={GLANCE.body} path={GLANCE.path} />
    </>
  );
}
