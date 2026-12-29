import styles from "./note.module.css";
import { Button } from "@/components/button/button.tsx";
import { openEditor } from "@/lib/flows/notes/edit-flow.ts";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { NoteLinkedFrom } from "./note-linked-from.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SubjectCard } from "@/components/subject-card/subject-card.tsx";
import { NoteIntro } from "@/components/facts/note-intro.tsx";
import { todayIso, type StoredNote } from "@/lib/notes/model.ts";
import { closedCard } from "@/lib/notes/closed-card.ts";
import { cardWithout, type GoalChip } from "@/lib/notes/goals.ts";
import { buildCard, cardHasContent, isSubject } from "@/lib/notes/subject-card.ts";
import { canRename, renameNote } from "@/lib/flows/notes/note-edit-flow.ts";
import { NoteEdit } from "./note-edit.tsx";
import { NoteActions } from "./note-actions.tsx";
import { NoteContent } from "./note-content.tsx";
import { NoteTags } from "./note-tags.tsx";
import { NoteProperties } from "./note-properties.tsx";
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
  onBack,
}: {
  note: StoredNote;
  notes: StoredNote[];
  goals: GoalChip[];
  answers?: Answer[];
  waiting: boolean;
  editing: boolean;
  onBack?: () => void;
}) {
  const { split, roomy } = useDesktopLayout();
  if (editing && !isFileNote(note)) return <NoteEdit key={note.path} note={note} />;

  const goalPaths = new Set(goals.map((g) => g.path));
  const card = isSubject(note)
    ? closedCard(cardWithout(buildCard(notes, note, todayIso()), goalPaths), notes)
    : undefined;
  const cardPart = card && cardHasContent(card) && <SubjectCard card={card} />;
  const isBeside = roomy && !isFileNote(note);
  const side = (
    <>
      {split && !isFileNote(note) && <NoteProperties note={note} notes={notes} />}
      <NoteTags note={note} />
      <RelatedGoals goals={goals} />
    </>
  );
  const body = (
    <>
      {waiting && <p className={styles.pending}>{copy.common.syncing}</p>}
      <NoteAbout note={note}>{cardPart}</NoteAbout>
      <NoteContent
        note={note}
        notes={notes}
        answers={answers}
        goalPaths={goalPaths}
        linkedBeside={isBeside}
      />
    </>
  );

  return (
    <>
      <PageHeader
        onBack={onBack}
        action={
          <>
            {split && !isFileNote(note) && (
              <Button size="sm" variant="outlined" onClick={() => void openEditor(note.path)}>
                {copy.common.edit}
              </Button>
            )}
            <NoteActions note={note} />
          </>
        }
      />
      <NoteIntro
        note={note}
        notes={notes}
        onRename={canRename(note) ? (title) => void renameNote(note, title) : undefined}
      />
      {isBeside ? (
        <div className={styles.beside}>
          <div className={styles.column}>{body}</div>
          <aside className={styles.column}>
            {side}
            <NoteLinkedFrom notes={notes} path={note.path} skip={goalPaths} />
          </aside>
        </div>
      ) : (
        <>
          {side}
          {body}
        </>
      )}
    </>
  );
}
