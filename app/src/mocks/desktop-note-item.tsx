import type { ReactNode } from "react";
import { Button } from "@/components/button/button.tsx";
import { DateFacts } from "@/components/facts/date-facts.tsx";
import facts from "@/components/facts/facts.module.css";
import { PersonFacts } from "@/components/facts/person-facts.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SubjectCard } from "@/components/subject-card/subject-card.tsx";
import { TimelineLink } from "@/components/timeline-link/timeline-link.tsx";
import { copy } from "@/content/index.ts";
import { openEditor } from "@/flows/edit-flow.ts";
import { useLoaded } from "@/hooks/use-loaded.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { birthdayFact, findPartner, str } from "@/lib/notes/facts.ts";
import { cardWithout } from "@/lib/notes/goals.ts";
import { todayIso, type StoredNote } from "@/lib/notes/model.ts";
import { hasDateFacts, introDates, introNames } from "@/lib/notes/note-intro.ts";
import { buildCard, cardHasContent, isSubject } from "@/lib/notes/subject-card.ts";
import { fetchNoteGoals } from "@/lib/sync/goals-api.ts";
import { NoteAbsent } from "@/screens/note/note-absent.tsx";
import { NoteActions } from "@/screens/note/note-actions.tsx";
import { NoteBody } from "@/screens/note/note-body.tsx";
import { NoteLinkedFrom } from "@/screens/note/note-linked-from.tsx";
import { OpenQuestions } from "@/screens/note/open-questions.tsx";
import { RelatedGoals } from "@/screens/note/related-goals.tsx";
import { useDesktopLayout } from "./desktop-layout.ts";
import { changeOf, editorSampleOf, noteSub } from "./desktop-note-data.ts";
import { saveStoryNote } from "./desktop-store.ts";
import styles from "./desktop.module.css";
import type { FieldId } from "./editor-data.ts";
import { fieldView } from "./editor-fields.ts";
import { pickOnPage } from "./editor-pickers.tsx";
import { EditorProperties } from "./editor-properties.tsx";

interface PartProps {
  note: StoredNote;
  notes: StoredNote[];
}

function NoteFacts({ note, notes }: PartProps) {
  const dates = introDates(note);
  const isPerson = note.type === "Person";
  if (!isPerson && !hasDateFacts(dates)) return null;
  return (
    <dl className={facts.facts}>
      <PersonFacts
        note={note}
        birthday={birthdayFact(str(note.meta.birthday))}
        partner={isPerson ? findPartner(note, notes) : null}
      />
      <DateFacts from={note.path} dates={dates} />
    </dl>
  );
}

function NoteProperties({ note, notes }: PartProps) {
  const { roomy } = useDesktopLayout();
  const sample = editorSampleOf(note, notes);

  async function pick(id: FieldId) {
    const change = await pickOnPage(id, sample, sample.values);
    if (change) await saveStoryNote(note.path, changeOf(note, notes, change));
  }

  return (
    <EditorProperties
      fields={sample.fields.map((id) => fieldView(id, sample.values))}
      layout={roomy ? "rows" : "tiles"}
      onOpen={(id) => void pick(id)}
    />
  );
}

function NoteText({ note, notes, skip }: PartProps & { skip: Set<string> }) {
  const card = cardWithout(buildCard(notes, note, todayIso()), skip);
  return (
    <>
      {isSubject(note) && (
        <>
          {cardHasContent(card) && <SubjectCard card={card} />}
          <TimelineLink path={note.path} />
        </>
      )}
      <OpenQuestions note={note} />
      <NoteBody note={note} onEdit={() => openEditor(note.path)} />
    </>
  );
}

function NoteLayout({
  side,
  end,
  children,
}: {
  side: ReactNode;
  end: ReactNode;
  children: ReactNode;
}) {
  const { roomy } = useDesktopLayout();
  if (!roomy)
    return (
      <>
        {side}
        {children}
        {end}
      </>
    );
  return (
    <div className={styles.beside}>
      <div className={styles.column}>{children}</div>
      <aside className={styles.column}>
        {side}
        {end}
      </aside>
    </div>
  );
}

export function DesktopNoteItem({ path, onBack }: { path: string; onBack?: () => void }) {
  const notes = useNotes();
  const { loaded } = useLoaded(() => fetchNoteGoals(path), path);
  const note = notes?.find((one) => one.path === path);
  if (!notes) return null;
  if (!note) return <NoteAbsent path={path} />;
  const goals = loaded.kind === "ready" ? loaded.data : [];
  const skip = new Set(goals.map((goal) => goal.path));
  return (
    <>
      <PageHeader
        title={introNames(note).title}
        sub={noteSub(note)}
        onBack={onBack}
        action={
          <>
            <Button size="sm" variant="outlined" onClick={() => openEditor(path)}>
              {copy.common.edit}
            </Button>
            <NoteActions note={note} />
          </>
        }
      />
      <NoteLayout
        side={
          <>
            <NoteFacts note={note} notes={notes} />
            <NoteProperties note={note} notes={notes} />
            <RelatedGoals goals={goals} />
          </>
        }
        end={<NoteLinkedFrom notes={notes} path={path} skip={skip} />}
      >
        <NoteText note={note} notes={notes} skip={skip} />
      </NoteLayout>
    </>
  );
}
