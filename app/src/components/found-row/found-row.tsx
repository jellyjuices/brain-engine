import { ListRow } from "@/components/list/list-row.tsx";
import { retryFound } from "@/lib/flows/inbox/found-flow.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import { checkHref, sectionCounts, type Found } from "@/lib/notes/found-rows.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";

const LOOKS = { journal: "journal", answer: "intake", resource: "resource" } as const;

export function FoundRow({ found }: { found: Found }) {
  const { run } = useGuarded();
  const look = kindLook(LOOKS[found.source]);
  const group = found.group;
  if (found.state === "ready" && group) {
    const counts = sectionCounts(group.items ?? []);
    return (
      <ListRow
        {...look}
        title={found.title}
        sub={group.kind === "enrich" ? copy.found.forResource(counts) : copy.found.summary(counts)}
        mark={copy.found.ready}
        href={checkHref(group.id)}
      />
    );
  }
  if (found.state === "failed" && group)
    return (
      <ListRow
        {...look}
        title={found.title}
        sub={copy.found.failed}
        onClick={() => void run(() => retryFound(group))}
      />
    );
  if (found.state === "waits")
    return (
      <ListRow
        {...look}
        title={found.title}
        locked={found.locked}
        sub={copy.found.waits}
        href={noteHref(found.path)}
      />
    );
  return <ListRow {...look} title={found.title} sub={copy.found.reading} busy />;
}
