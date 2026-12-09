import styles from "./facts.module.css";
import { Chip } from "@/components/chip/chip.tsx";
import { PageTitle } from "@/components/page-header/page-title.tsx";
import { sentence } from "@/lib/notes/facts.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import type { IntroNames } from "@/lib/notes/note-intro.ts";
import { copy } from "@/content/index.ts";

interface NoteHeaderProps {
  note: StoredNote;
  names: IntroNames;
  onRename?: (title: string) => void;
}

export function NoteHeader({ note, names, onRename }: NoteHeaderProps) {
  const { title, nick, pronouns } = names;
  const showDesc = note.description && note.description.trim() !== title.trim();
  const area = note.type !== "Capture" ? note.area : undefined;
  return (
    <>
      {note.type !== "Capture" && (
        <p className={styles.kicker}>
          {note.type ?? copy.common.note}
          {area && (
            <>
              {" · "}
              <a className={styles.factLink} href={noteHref(`areas/${area}.md`)}>
                {sentence(area.replace(/-/g, " "))}
              </a>
            </>
          )}
        </p>
      )}
      <PageTitle
        title={title}
        className={styles.noteTitle}
        label={copy.notes.editTitle}
        onRename={onRename}
      />
      {(nick || pronouns) && (
        <p className={styles.noteWho}>
          {nick && <span className={styles.noteNick}>{nick}</span>}
          {pronouns && <Chip label={pronouns} />}
        </p>
      )}
      {showDesc && <p className={styles.noteDesc}>{note.description}</p>}
    </>
  );
}
