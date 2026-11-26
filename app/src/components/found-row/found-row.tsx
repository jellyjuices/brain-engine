import { ListRow } from "@/components/list/list-row.tsx";
import { retryFound } from "@/flows/found-flow.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import { checkHref, sectionCounts, type Found } from "@/lib/notes/found-rows.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";

export function FoundRow({ found }: { found: Found }) {
  const { run } = useGuarded();
  const look = kindLook(found.source === "journal" ? "journal" : "intake");
  const group = found.group;
  if (found.state === "ready" && group)
    return (
      <ListRow
        {...look}
        title={found.title}
        sub={copy.found.summary(sectionCounts(group.items ?? []))}
        mark={copy.found.ready}
        href={checkHref(group.id)}
      />
    );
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
      <ListRow {...look} title={found.title} sub={copy.found.waits} href={noteHref(found.path)} />
    );
  return <ListRow {...look} title={found.title} sub={copy.found.reading} busy />;
}
