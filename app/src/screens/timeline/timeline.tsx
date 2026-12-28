import { CheckIcon, PlusIcon } from "@phosphor-icons/react";
import { Chip } from "@/components/chip/chip.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SyncStatus } from "@/components/sync-status/sync-status.tsx";
import { copy } from "@/content/index.ts";
import { addToTimeline } from "@/flows/timeline-flow.ts";
import { useChanges } from "@/hooks/use-changes.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { noteHref, slugOf } from "@/lib/notes/model.ts";
import { isSubject } from "@/lib/notes/subject-card.ts";
import { TimelineAnswer } from "./timeline-answer.tsx";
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
        action={
          subject &&
          isSubject(subject) && (
            <IconButton
              icon={PlusIcon}
              label={copy.ask.addTo(name)}
              variant="secondary"
              onClick={() => addToTimeline(subject)}
            />
          )
        }
      >
        {changes && <NewCount after={changes.after} />}
      </PageHeader>
      {subject && <SyncStatus writes />}
      {changes && <TimelineAnswer key={path} path={path} />}
      <TimelineBody loaded={loaded} notes={notes ?? []} name={name} onRetry={retry} />
    </>
  );
}
