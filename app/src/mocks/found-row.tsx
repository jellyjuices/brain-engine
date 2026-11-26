import { ListRow } from "@/components/list/list-row.tsx";
import { kindLook } from "@/lib/notes/kinds.ts";
import inbox from "@/screens/inbox/inbox.module.css";
import { foundCopy } from "./found-check-copy.ts";
import type { FoundSource } from "./found-check-data.ts";

export function FoundRow({
  source,
  onOpen,
  onRetry,
}: {
  source: FoundSource;
  onOpen: () => void;
  onRetry: () => void;
}) {
  const look = kindLook(source.kind);
  if (source.state === "ready")
    return (
      <ListRow
        {...look}
        title={source.title}
        sub={foundCopy.found(source.items)}
        end={<span role="img" aria-label={foundCopy.ready} className={inbox.guessDot} />}
        onClick={onOpen}
      />
    );
  if (source.state === "failed")
    return <ListRow {...look} title={source.title} sub={foundCopy.failed} onClick={onRetry} />;
  return <ListRow {...look} title={source.title} sub={foundCopy.reading} busy />;
}
