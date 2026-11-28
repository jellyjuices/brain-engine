import { requestAdd } from "@/components/add-panel/add-request.ts";
import styles from "./note.module.css";
import { PencilSimpleIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { useEffect } from "react";
import { Button } from "@/components/button/button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { SubjectCard } from "@/components/subject-card/subject-card.tsx";
import { NoteIntro } from "@/components/facts/note-intro.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { useNotes } from "@/hooks/use-notes.ts";
import { typeLook } from "@/lib/notes/kinds.ts";
import { noteHref, todayIso } from "@/lib/notes/model.ts";
import { useLoaded } from "@/hooks/use-loaded.ts";
import { cardWithout } from "@/lib/notes/goals.ts";
import { fetchNoteGoals } from "@/lib/sync/goals-api.ts";
import { backlinksOf, buildCard, cardHasContent, isSubject } from "@/lib/notes/subject-card.ts";
import { back } from "@/lib/platform/router.ts";
import { syncNow } from "@/lib/sync/sync.ts";
import { openEditor } from "@/flows/edit-flow.ts";
import { canDeleteNote, deleteNote } from "@/flows/delete-note-flow.ts";
import { NoteBody } from "./note-body.tsx";
import { RelatedGoals } from "./related-goals.tsx";
import { FileBody } from "./file-body.tsx";
import { FileResults } from "./file-results.tsx";
import { isFileNote } from "@/lib/notes/file-results.ts";
import { NoteConflict } from "./note-conflict.tsx";
import { NoteMissing } from "./note-missing.tsx";
import { NoteLoading } from "./note-loading.tsx";
import { useNoteStatus } from "./use-note-status.ts";
import { copy } from "@/content/index.ts";

export function NoteRead({ path }: { path: string }) {
  const notes = useNotes();
  const status = useNoteStatus(path);
  const { loaded: goalsLoaded } = useLoaded(() => fetchNoteGoals(path), path);

  useEffect(() => {
    void syncNow();
  }, [path]);

  if (!notes || !status.loaded) return <NoteLoading />;
  const note = notes.find((n) => n.path === path);
  if (!note) return <NoteMissing path={path} />;
  if (status.conflict) return <NoteConflict note={note} conflict={status.conflict} />;

  const goals = goalsLoaded.kind === "ready" ? goalsLoaded.data : [];
  const goalPaths = new Set(goals.map((g) => g.path));
  const card = isSubject(note)
    ? cardWithout(buildCard(notes, note, todayIso()), goalPaths)
    : undefined;
  const showCard = !!card && cardHasContent(card);
  const links = backlinksOf(notes, path).filter((l) => !goalPaths.has(l.path));
  const file = isFileNote(note);

  return (
    <>
      <PageHeader
        onBack={() => back()}
        action={
          <IconButton
            icon={PencilSimpleIcon}
            label={copy.common.edit}
            onClick={() => openEditor(path)}
          />
        }
      />
      <NoteIntro note={note} notes={notes} />
      <RelatedGoals goals={goals} />
      {status.waiting && <p className={styles.pending}>{copy.notes.editWaiting}</p>}
      {showCard && <SubjectCard card={card} />}
      {file ? (
        <>
          <FileBody note={note} />
          <FileResults note={note} notes={notes} />
        </>
      ) : (
        <>
          <NoteBody note={note} />
          <div className={styles.addHere}>
            <Button
              variant="outlined"
              icon={PlusIcon}
              block
              onClick={() => requestAdd({ into: path })}
            >
              {copy.add.addHere}
            </Button>
          </div>
        </>
      )}
      {!file && links.length > 0 && (
        <section>
          <SectionHeader title={copy.notes.linkedFrom} />
          <List>
            {links.map((l) => (
              <ListRow
                key={l.path}
                {...typeLook(l.type)}
                href={noteHref(l.path)}
                title={l.title}
                end={l.type}
              />
            ))}
          </List>
        </section>
      )}
      {canDeleteNote(note) && (
        <div className={styles.addHere}>
          <Button
            variant="danger"
            icon={TrashIcon}
            block
            onClick={() => void deleteNote(note).then((gone) => gone && back())}
          >
            {copy.notes.delete}
          </Button>
        </div>
      )}
    </>
  );
}
