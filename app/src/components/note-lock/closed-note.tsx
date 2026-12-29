import { LockGate } from "@/components/lock-gate/lock-gate.tsx";
import { useLockGate } from "@/components/lock-gate/use-lock-gate.ts";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { openNote } from "@/lib/lock/open-note.ts";
import { shownName } from "@/lib/notes/locks.ts";
import type { StoredNote } from "@/lib/notes/model.ts";

export function ClosedNote({ note, onBack }: { note: StoredNote; onBack?: () => void }) {
  const { title } = copy.privacy.locked;
  const gate = useLockGate(title, () => openNote(note.path));
  return (
    <>
      <PageHeader title={shownName(note).title} onBack={onBack} />
      <LockGate title={title} {...gate} />
    </>
  );
}
