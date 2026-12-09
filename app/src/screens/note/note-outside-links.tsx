import { useMemo } from "react";
import { outsideLinks } from "@shared/outside.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { linkSub } from "@/components/outside/outside-items.ts";
import { outsideSheet } from "@/components/outside/outside-sheet.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { usePullJobs } from "@/hooks/use-pull-jobs.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { toolIcon } from "@/lib/notes/outside.ts";
import { isSubject } from "@/lib/notes/subject-card.ts";
import { copy } from "@/content/index.ts";

export function NoteOutsideLinks({ note }: { note: StoredNote }) {
  const links = useMemo(() => (isSubject(note) ? outsideLinks(note.body) : []), [note]);
  const jobs = usePullJobs(links.length > 0);
  if (!links.length) return null;
  return (
    <section>
      <SectionHeader title={copy.outside.links} count={links.length} />
      <List>
        {links.map((l) => (
          <ListRow
            key={l.url}
            icon={toolIcon(l.tool)}
            title={l.title}
            sub={linkSub(l, jobs.get(l.url))}
            chevron
            onClick={() => void outsideSheet(l)}
          />
        ))}
      </List>
    </section>
  );
}
