import styles from "./note.module.css";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SubjectCard } from "@/components/subject-card/subject-card.tsx";
import { NoteIntro } from "@/components/facts/note-intro.tsx";
import { todayIso, type StoredNote } from "@/lib/notes/model.ts";
import { cardWithout, type GoalChip } from "@/lib/notes/goals.ts";
import { buildCard, cardHasContent, isSubject } from "@/lib/notes/subject-card.ts";
import { back } from "@/lib/platform/router.ts";
import { canRename, renameNote } from "@/lib/flows/notes/note-edit-flow.ts";
import { NoteEdit } from "./note-edit.tsx";
import { NoteActions } from "./note-actions.tsx";
import { NoteContent } from "./note-content.tsx";
import { NoteTags } from "./note-tags.tsx";
import { RelatedGoals } from "./related-goals.tsx";
import { isFileNote } from "@/lib/notes/file-results.ts";
import type { Answer } from "@/lib/sync/answers-api.ts";
import { copy } from "@/content/index.ts";
import { NoteAbout } from "./note-about.tsx";

export function NoteView({
  note,
  notes,
  goals,
  answers,
  waiting,
  editing,
  onBack = () => back(),
}: {
  note: StoredNote;
  notes: StoredNote[];
  goals: GoalChip[];
  answers?: Answer[];
  waiting: boolean;
  editing: boolean;
  onBack?: () => void;
}) {
  const goalPaths = new Set(goals.map((g) => g.path));
  const card = isSubject(note)
    ? cardWithout(buildCard(notes, note, todayIso()), goalPaths)
    : undefined;
  const cardPart = card && cardHasContent(card) && <SubjectCard card={card} />;
  const intro = (
    <NoteIntro
      note={note}
      notes={notes}
      onRename={canRename(note) ? (title) => void renameNote(note, title) : undefined}
    />
  );

  if (editing && !isFileNote(note))
    return (
      <NoteEdit key={note.path} note={note}>
        {intro}
        <RelatedGoals goals={goals} />
        {cardPart}
      </NoteEdit>
    );

  return (
    <>
      <PageHeader onBack={onBack} action={<NoteActions note={note} />} />
      {intro}
      <NoteTags note={note} />
      <RelatedGoals goals={goals} />
      {waiting && <p className={styles.pending}>{copy.common.syncing}</p>}
      <NoteAbout note={note}>{cardPart}</NoteAbout>
      <NoteContent note={note} notes={notes} answers={answers} goalPaths={goalPaths} />
    </>
  );
}
