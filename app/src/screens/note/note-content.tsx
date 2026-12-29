import { AudioPlayer } from "@/components/audio-player/audio-player.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { openEditor } from "@/lib/flows/notes/edit-flow.ts";
import { isFileNote } from "@/lib/notes/file-results.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import type { Answer } from "@/lib/sync/answers-api.ts";
import { copy } from "@/content/index.ts";
import { FileBody } from "./file-body.tsx";
import { FileResults } from "./file-results.tsx";
import { NoteBody } from "./note-body.tsx";
import { NoteLinkedFrom } from "./note-linked-from.tsx";
import { NoteOutsideLinks } from "./note-outside-links.tsx";
import { OpenQuestions } from "./open-questions.tsx";

export function NoteContent({
  note,
  notes,
  answers,
  goalPaths,
  linkedBeside,
}: {
  note: StoredNote;
  notes: StoredNote[];
  answers?: Answer[];
  goalPaths: Set<string>;
  linkedBeside?: boolean;
}) {
  if (isFileNote(note))
    return (
      <>
        <FileBody note={note} />
        <FileResults note={note} notes={notes} />
      </>
    );
  return (
    <>
      <OpenQuestions note={note} />
      {typeof note.meta.audio === "string" && (
        <AudioPlayer path={note.path}>
          <SectionHeader title={copy.voice.transcript} />
        </AudioPlayer>
      )}
      <NoteBody note={note} answers={answers} onEdit={() => void openEditor(note.path)} />
      <NoteOutsideLinks note={note} />
      {!linkedBeside && <NoteLinkedFrom notes={notes} path={note.path} skip={goalPaths} />}
    </>
  );
}
