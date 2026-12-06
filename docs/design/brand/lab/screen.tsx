import {
  BookOpenIcon,
  ChatCircleDotsIcon,
  CheckSquareIcon,
  DotsThreeIcon,
  FileTextIcon,
  HouseIcon,
  PackageIcon,
  UserIcon,
} from "@phosphor-icons/react";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { TodoRow } from "@/components/todo-row/todo-row.tsx";
import { TabBar } from "@/shell/tab-bar/tab-bar.tsx";
import { whenLabel } from "@/lib/notes/when-label.ts";

export const KINDS = [
  { shape: "todo", icon: CheckSquareIcon, title: "To-do" },
  { shape: "journal", icon: BookOpenIcon, title: "Journal" },
  { shape: "person", icon: UserIcon, title: "Person" },
  { shape: "place", icon: HouseIcon, title: "Place" },
  { shape: "thing", icon: PackageIcon, title: "Thing" },
  { shape: "file", icon: FileTextIcon, title: "File" },
  { shape: "intake", icon: ChatCircleDotsIcon, title: "Intake" },
  { shape: "other", icon: DotsThreeIcon, title: "Other" },
] as const;

const NOW = "2026-12-06";
const TODOS = [
  { title: "Book the dentist", tag: "Health", due: "2026-12-04" },
  { title: "Send the lease back", tag: "Home", due: "2026-12-06" },
  { title: "Ask Sam about the trip", tag: "Relationships", due: "2026-12-06" },
];

export function Screen({ name }: { name: string }) {
  return (
    <div className="shell">
      <main className="lab-screen-main">
        <PageHeader title={name} kicker="Saturday, December 6" glow />
        <SectionHeader title="Late" count={1} tone="late" />
        <List variant="plain">
          <Row {...TODOS[0]} />
        </List>
        <SectionHeader title="Today" count={2} />
        <List variant="plain">
          <Row {...TODOS[1]} />
          <Row {...TODOS[2]} />
        </List>
        <SectionHeader title="Add" />
        <List variant="outlined">
          {KINDS.slice(0, 4).map((k) => (
            <ListRow key={k.shape} shape={k.shape} icon={k.icon} title={k.title} />
          ))}
        </List>
      </main>
      <TabBar />
    </div>
  );
}

function Row({ title, tag, due }: { title: string; tag: string; due: string }) {
  return (
    <TodoRow
      title={title}
      surface="primary"
      start={<Checkbox label={title} />}
      tag={tag}
      when={whenLabel({ due }, NOW)}
    />
  );
}
