import styles from "./note.module.css";
import { DotsThreeIcon } from "@phosphor-icons/react";
import { useEffect } from "react";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { SubjectCard } from "@/components/subject-card/subject-card.tsx";
import { NoteIntro } from "@/components/facts/note-intro.tsx";
import { useNotes } from "@/hooks/use-notes.ts";
import { todayIso } from "@/lib/notes/model.ts";
import { useLoaded } from "@/hooks/use-loaded.ts";
import { cardWithout } from "@/lib/notes/goals.ts";
import { fetchNoteGoals } from "@/lib/sync/goals-api.ts";
import { buildCard, cardHasContent, isSubject } from "@/lib/notes/subject-card.ts";
import { NoteLinkedFrom } from "./note-linked-from.tsx";
import { NoteOutsideLinks } from "./note-outside-links.tsx";
import { back } from "@/lib/platform/router.ts";
import { syncNow } from "@/lib/sync/sync.ts";
import { openNoteOptions } from "@/flows/note-tags-flow.ts";
import { canRename, renameNote } from "@/flows/note-edit-flow.ts";
import { openEditor } from "@/flows/edit-flow.ts";
import { NoteEdit } from "./note-edit.tsx";
import { NoteBody } from "./note-body.tsx";
import { NoteTags } from "./note-tags.tsx";
import { RelatedGoals } from "./related-goals.tsx";
import { FileBody } from "./file-body.tsx";
import { FileResults } from "./file-results.tsx";
import { isFileNote } from "@/lib/notes/file-results.ts";
import { NoteConflict } from "./note-conflict.tsx";
import { NoteAbsent } from "./note-absent.tsx";
import { NoteLoading } from "./note-loading.tsx";
import { useNoteStatus } from "./use-note-status.ts";
import { copy } from "@/content/index.ts";
import { OpenQuestions } from "./open-questions.tsx";
import { AudioPlayer } from "@/components/audio-player/audio-player.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { TimelineLink } from "@/components/timeline-link/timeline-link.tsx";

export function NoteRead({ path, editing = false }: { path: string; editing?: boolean }) {
  const notes = useNotes();
  const status = useNoteStatus(path);
  const { loaded: goalsLoaded } = useLoaded(() => fetchNoteGoals(path), path);

  useEffect(() => {
    void syncNow();
  }, [path]);

  if (!notes || !status.loaded) return <NoteLoading />;
  const note = notes.find((n) => n.path === path);
  if (!note) return <NoteAbsent path={path} />;
  if (status.conflict) return <NoteConflict note={note} conflict={status.conflict} />;

  const goals = goalsLoaded.kind === "ready" ? goalsLoaded.data : [];
  const goalPaths = new Set(goals.map((g) => g.path));
  const card = isSubject(note)
    ? cardWithout(buildCard(notes, note, todayIso()), goalPaths)
    : undefined;
  const cardPart = card && cardHasContent(card) && <SubjectCard card={card} />;
  const file = isFileNote(note);
  const intro = (
    <NoteIntro
      note={note}
      notes={notes}
      onRename={canRename(note) ? (title) => void renameNote(note, title) : undefined}
    />
  );

  if (editing && !file)
    return (
      <NoteEdit key={path} note={note}>
        {intro}
        <RelatedGoals goals={goals} />
        {cardPart}
      </NoteEdit>
    );

  return (
    <>
      <PageHeader
        onBack={() => back()}
        action={
          <IconButton
            icon={DotsThreeIcon}
            label={copy.notes.options}
            onClick={() => void openNoteOptions(note)}
          />
        }
      />
      {intro}
      <NoteTags note={note} />
      <RelatedGoals goals={goals} />
      {status.waiting && <p className={styles.pending}>{copy.notes.editWaiting}</p>}
      {isSubject(note) && (
        <div className={styles.about}>
          {cardPart}
          <TimelineLink path={note.path} />
        </div>
      )}
      {file ? (
        <>
          <FileBody note={note} />
          <FileResults note={note} notes={notes} />
        </>
      ) : (
        <>
          <OpenQuestions note={note} />
          {typeof note.meta.audio === "string" && (
            <AudioPlayer path={path}>
              <SectionHeader title={copy.voice.transcript} />
            </AudioPlayer>
          )}
          <NoteBody note={note} onEdit={() => openEditor(path)} />
          <NoteOutsideLinks note={note} />
          <NoteLinkedFrom notes={notes} path={path} skip={goalPaths} />
        </>
      )}
    </>
  );
}
