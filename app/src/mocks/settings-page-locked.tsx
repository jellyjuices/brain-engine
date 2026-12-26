import { useState } from "react";
import { FingerprintIcon, LockKeyIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { KindIcon } from "@/components/kind-icon/kind-icon.tsx";
import { Markdown } from "@/components/markdown/markdown.tsx";
import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { copy } from "@/content/index.ts";
import type { PrivateNote } from "./settings-page-privacy-data.ts";
import { LOCKED_WORDS } from "./settings-page-privacy-words.ts";
import { useWait } from "./use-wait.ts";
import styles from "./settings-page.module.css";

export interface LockGateProps {
  title: string;
  body: string;
  finger: boolean;
  onOpen: () => void;
}

export function LockGate({ title, body, finger, onOpen }: LockGateProps) {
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
    <EmptyState
      illustration={<KindIcon name="note" icon={LockKeyIcon} size="xl" />}
      title={title}
      body={body}
      action={
        <>
          {finger && (
            <Button
              icon={FingerprintIcon}
              busy={waiting}
              busyLabel={copy.lock.fpWaiting}
              disabled={waiting}
              onClick={() => wait(onOpen)}
            >
              {copy.lock.useFingerprint}
            </Button>
          )}
          <Button
            variant={finger ? "outlined" : "primary"}
            disabled={waiting}
            onClick={() => void typePassword()}
          >
            {LOCKED_WORDS.usePassword}
          </Button>
        </>
      }
    />
  );
}

export function LockedNotePage({ note, finger }: { note: PrivateNote; finger: boolean }) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <LockGate
        title={LOCKED_WORDS.title}
        body={LOCKED_WORDS.body(finger)}
        finger={finger}
        onOpen={() => setOpen(true)}
      />
    );
  return (
    <>
      <Markdown src={note.body} path={note.id} />
      <p role="status" className={styles.line}>
        {LOCKED_WORDS.relocks}
      </p>
    </>
  );
}
