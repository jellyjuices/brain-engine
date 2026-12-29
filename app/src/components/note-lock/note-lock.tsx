import type { ReactNode } from "react";
import { copy } from "@/content/index.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { isLocked } from "@/lib/notes/locks.ts";
import { ClosedNote } from "./closed-note.tsx";
import styles from "./note-lock.module.css";
import { useOpenNote } from "./use-open-note.ts";

export interface NoteLockProps {
  path: string;
  loading?: ReactNode;
  quiet?: boolean;
  onBack?: () => void;
  children: ReactNode;
}

export function NoteLock({ path, loading = null, quiet, onBack, children }: NoteLockProps) {
  const notes = useNotes();
  const note = notes?.find((one) => one.path === path);
  const locked = !!note && isLocked(note);
  const isOpen = useOpenNote(path, !!note && !locked);
  if (!notes) return loading;
  if (locked && !isOpen) return <ClosedNote note={note} onBack={onBack} />;
  return (
    <>
      {children}
      {locked && !quiet && (
        <p role="status" className={styles.relocks}>
          {copy.privacy.locked.relocks}
        </p>
      )}
    </>
  );
}
