import { useEffect } from "react";
import { NoteLock } from "@/components/note-lock/note-lock.tsx";
import { useNotes } from "@/hooks/use-notes.ts";
import { useLoaded } from "@/hooks/use-loaded.ts";
import { back } from "@/lib/platform/router.ts";
import { fetchNoteGoals } from "@/lib/sync/goals-api.ts";
import { syncNow } from "@/lib/sync/sync.ts";
import { NoteConflict } from "./note-conflict.tsx";
import { NoteAbsent } from "./note-absent.tsx";
import { NoteLoading } from "./note-loading.tsx";
import { NoteView } from "./note-view.tsx";
import { useNoteStatus } from "./use-note-status.ts";
import { useLensAnswers } from "./use-lens-answers.ts";

interface NoteReadProps {
  path: string;
  editing?: boolean;
  onBack?: () => void;
}

export function NoteRead(props: NoteReadProps) {
  const { path, editing, onBack } = props;
  return (
    <NoteLock
      path={path}
      quiet={editing}
      loading={<NoteLoading onBack={onBack} />}
      onBack={onBack ?? (() => back())}
    >
      <OpenNoteRead {...props} />
    </NoteLock>
  );
}

function OpenNoteRead({ path, editing = false, onBack }: NoteReadProps) {
  const notes = useNotes();
  const status = useNoteStatus(path);
  const { loaded: goalsLoaded } = useLoaded(() => fetchNoteGoals(path), path);

  const note = notes?.find((n) => n.path === path);
  const answers = useLensAnswers(path, note);

  useEffect(() => {
    void syncNow();
  }, [path]);

  if (!notes || !status.loaded) return <NoteLoading onBack={onBack} />;
  if (!note) return <NoteAbsent path={path} onBack={onBack} />;
  if (status.conflict)
    return <NoteConflict note={note} conflict={status.conflict} onBack={onBack} />;

  return (
    <NoteView
      note={note}
      notes={notes}
      goals={goalsLoaded.kind === "ready" ? goalsLoaded.data : []}
      answers={answers}
      waiting={status.waiting}
      editing={editing}
      onBack={onBack}
    />
  );
}
