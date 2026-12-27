import type { ReactNode } from "react";
import { TimelineLink } from "@/components/timeline-link/timeline-link.tsx";
import type { StoredNote } from "@/lib/notes/model.ts";
import { hasTimeline, isSubject } from "@/lib/notes/subject-card.ts";
import styles from "./note.module.css";

export function NoteAbout({ note, children }: { note: StoredNote; children: ReactNode }) {
  const showsTimeline = isSubject(note) && hasTimeline(note);
  if (!children && !showsTimeline) return null;
  return (
    <div className={styles.about}>
      {children}
      {showsTimeline && <TimelineLink path={note.path} />}
    </div>
  );
}
