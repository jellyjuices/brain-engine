import styles from "./timeline.module.css";
import { CheckIcon, PlusIcon } from "@/components/icons/phosphor/index.ts";
import { requestAdd } from "@/components/add-panel/add-request.ts";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { Chip } from "@/components/chip/chip.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { openTimelineLine } from "@/lib/flows/notes/timeline-flow.ts";
import { useChanges } from "@/hooks/use-changes.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { isLocked } from "@/lib/notes/locks.ts";
import { longDate, slugOf } from "@/lib/notes/model.ts";
import { timelineMonths } from "@/lib/notes/timeline.ts";
import { back } from "@/lib/platform/router.ts";
import type { Changes } from "@/lib/sync/changes-api.ts";
import { syncNow } from "@/lib/sync/sync.ts";
import { TimelineAnswer } from "./timeline-answer.tsx";

function months(changes: Changes, path: string) {
  return timelineMonths(changes.lines).map((month) => (
    <section key={month.month}>
      <SectionHeader title={month.label} count={month.lines.length} />
      <List>
        {month.lines.map((line) => (
          <ListRow
            key={`${line.path}:${line.date}:${line.text}`}
            title={line.text}
            clamp
            sub={longDate(line.date)}
            end={copy.ask.origin[line.origin]}
            mark={line.isNew ? copy.ask.newMark : undefined}
            onClick={() => void openTimelineLine(line, path)}
          />
        ))}
      </List>
    </section>
  ));
}

interface TimelineSubject {
  title: string;
  path: string;
  locked: boolean;
}

function body(changes: Changes | null | undefined, { title, path, locked }: TimelineSubject) {
  if (changes === undefined)
    return (
      <List>
        <ListRow title={copy.ask.timeline} busy />
      </List>
    );
  if (changes === null)
    return (
      <EmptyState
        kind="error"
        title={copy.ask.timelineFailed}
        onRetry={() => syncNow({ full: true })}
      />
    );
  if (changes.lines.length === 0) return <EmptyState title={copy.ask.empty(title)} />;
  return (
    <>
      {!locked && <TimelineAnswer path={path} />}
      {months(changes, path)}
    </>
  );
}

export function SubjectTimeline({ path }: { path: string }) {
  const note = useNotes()?.find((n) => n.path === path);
  const title = note?.title ?? slugOf(path);
  const changes = useChanges(path);
  const hasLines = !!changes && changes.lines.length > 0;

  return (
    <>
      <PageHeader
        kicker={title}
        title={copy.ask.timeline}
        onBack={() => back()}
        action={
          <IconButton
            icon={PlusIcon}
            variant="secondary"
            label={copy.ask.addTo(title)}
            onClick={() => requestAdd({ about: path, saved: copy.ask.addedTo })}
          />
        }
      >
        {hasLines && (
          <div className={styles.news}>
            {changes.after > 0 ? (
              <Chip variant="accent" label={copy.ask.newCount(changes.after)} />
            ) : (
              <Chip variant="check" icon={CheckIcon} label={copy.ask.noneNew} />
            )}
          </div>
        )}
      </PageHeader>
      {body(changes, { title, path, locked: !!note && isLocked(note) })}
    </>
  );
}
