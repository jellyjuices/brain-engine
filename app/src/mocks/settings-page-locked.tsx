import { useState } from "react";
import { LockGate } from "@/components/lock-gate/lock-gate.tsx";
import { Markdown } from "@/components/markdown/markdown.tsx";
import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { useShellLayout } from "@/shell/use-shell-layout.ts";
import { usePageNav } from "./settings-page-nest.tsx";
import type { PrivateNote } from "./settings-page-privacy-data.ts";
import { LOCKED_WORDS } from "./settings-page-privacy-words.ts";
import { useWait } from "./use-wait.ts";
import styles from "./settings-page.module.css";

export interface SampleGateProps {
  title: string;
  body: string;
  finger: boolean;
  onOpen: () => void;
}

export function SampleGate({ title, body, finger, onOpen }: SampleGateProps) {
  const { waiting, wait } = useWait();

  async function typePassword() {
    const typed = await oneFieldSheet({
      title,
      label: LOCKED_WORDS.password,
      button: LOCKED_WORDS.open,
      secret: true,
    });
    if (typed) onOpen();
  }

  return (
    <LockGate
      title={title}
      body={body}
      waiting={waiting}
      onFingerprint={finger ? () => wait(onOpen) : undefined}
      onPassword={() => void typePassword()}
    />
  );
}

export interface LockedNotePageProps {
  note: PrivateNote;
  closedTitle: string;
  finger: boolean;
}

export function LockedNotePage({ note, closedTitle, finger }: LockedNotePageProps) {
  const { back } = usePageNav();
  const wide = useShellLayout() === "wide";
  const [open, setOpen] = useState(false);
  return (
    <>
      <PageHeader title={open ? note.title : closedTitle} glow={!wide} onBack={back} />
      {open ? (
        <div className={styles.stack}>
          <Markdown src={note.body} path={note.id} />
          <p role="status" className={styles.line}>
            {LOCKED_WORDS.relocks}
          </p>
        </div>
      ) : (
        <SampleGate
          title={LOCKED_WORDS.title}
          body={`${LOCKED_WORDS.holdsWord} ${LOCKED_WORDS.openWith(finger)}`}
          finger={finger}
          onOpen={() => setOpen(true)}
        />
      )}
    </>
  );
}
