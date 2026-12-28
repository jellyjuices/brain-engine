import { CheckIcon } from "@phosphor-icons/react";
import { Chip } from "@/components/chip/chip.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SyncStatus } from "@/components/sync-status/sync-status.tsx";
import { copy } from "@/content/index.ts";
import { useChanges } from "@/hooks/use-changes.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { noteHref, slugOf } from "@/lib/notes/model.ts";
import { TimelineBody } from "./timeline-body.tsx";

function NewCount({ after }: { after: number }) {
  if (after > 0) return <Chip variant="accent" label={copy.ask.newCount(after)} />;
  return <Chip variant="check" icon={CheckIcon} label={copy.ask.noneNew} />;
}

export function TimelineScreen() {
  const { rest: path } = useRoute();
  const notes = useNotes();
  const { loaded, retry } = useChanges(path);
  const subject = notes?.find((n) => n.path === path);
  const name = subject?.title ?? slugOf(path);
  const changes = loaded.kind === "ready" && loaded.data.lines.length > 0 ? loaded.data : null;

  return (
    <>
      <PageHeader
        kicker={notes ? name : undefined}
        title={copy.ask.timeline}
        fallback={noteHref(path)}
      >
        {changes && <NewCount after={changes.after} />}
      </PageHeader>
      {changes && <SyncStatus writes />}
      <TimelineBody loaded={loaded} name={name} onRetry={retry} />
    </>
  );
}
