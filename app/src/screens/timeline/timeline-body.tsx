import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { copy } from "@/content/index.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import type { Changes } from "@/lib/sync/changes-api.ts";
import type { Loaded } from "@/lib/sync/loaded.ts";
import { TimelineMonths } from "./timeline-months.tsx";

export interface TimelineBodyProps {
  loaded: Loaded<Changes>;
  notes: StoredNote[];
  name: string;
  onRetry: () => void;
}

export function TimelineBody({ loaded, notes, name, onRetry }: TimelineBodyProps) {
  if (loaded.kind === "loading") return <EmptyState kind="loading" what={copy.ask.theTimeline} />;
  if (loaded.kind === "offline")
    return <EmptyState kind="offline" body={copy.ask.timelineOffline} />;
  if (loaded.kind === "missing")
    return <EmptyState title={copy.notes.missingTitle} body={copy.notes.missingBody} />;
  if (loaded.kind === "error")
    return (
      <EmptyState
        kind="error"
        what={copy.ask.theTimeline}
        body={copy.ask.timelineFailed}
        onRetry={onRetry}
      />
    );
  if (!loaded.data.lines.length) return <EmptyState title={copy.ask.empty(name)} />;
  return <TimelineMonths changes={loaded.data} notes={notes} />;
}
