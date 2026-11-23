import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import type { GoalLink } from "@shared/todos/index.ts";
import { typeLook } from "@/lib/notes/kinds.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { GoalSection } from "./goal-section.tsx";

export function GoalLinkList({ title, links }: { title: string; links: GoalLink[] }) {
  if (links.length === 0) return null;
  return (
    <GoalSection title={title}>
      <List>
        {links.map((link) => (
          <ListRow
            key={link.path}
            {...typeLook(link.type)}
            title={link.title}
            sub={link.role}
            href={noteHref(link.path)}
          />
        ))}
      </List>
    </GoalSection>
  );
}
