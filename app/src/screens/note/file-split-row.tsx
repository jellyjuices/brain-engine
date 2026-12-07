import type { Group } from "@shared/groups/index.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { checkHref, sectionCounts } from "@/lib/notes/found-rows.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import { copy } from "@/content/index.ts";

export function FileSplitRow({ group }: { group: Group }) {
  return (
    <List>
      <ListRow
        {...kindLook("resource")}
        title={copy.found.summary(sectionCounts(group.items ?? []))}
        mark={copy.found.ready}
        href={checkHref(group.id)}
      />
    </List>
  );
}
