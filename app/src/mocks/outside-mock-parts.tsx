import {
  ArrowClockwiseIcon,
  ArrowSquareOutIcon,
  CalendarDotsIcon,
  CheckIcon,
  DotsThreeIcon,
  PencilSimpleIcon,
} from "@phosphor-icons/react";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { NoteIntro } from "@/components/facts/note-intro.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { MenuGroups, type MenuItem } from "@/components/list/menu-groups.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { TodoSheetHeader } from "@/components/todo-sheet/todo-sheet-header.tsx";
import { TodoRow } from "@/components/todo-row/todo-row.tsx";
import { todayIso } from "@/lib/notes/model.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import { copy } from "@/content/index.ts";
import { MockFrame } from "./resource-mock-frame.tsx";
import { LINKS, SUBJECT, fromLabel, readLabel, type OutsideLink } from "./outside-mock-data.ts";

export type ChipSlot = "from" | "tag" | "none";

function linkRows(link: OutsideLink, finish: (id: string | null) => void): MenuItem[] {
  return [
    {
      id: "open",
      icon: ArrowSquareOutIcon,
      title: `Open in ${link.tool}`,
      onClick: () => finish("open"),
    },
    ...(link.read
      ? [
          {
            id: "again",
            icon: ArrowClockwiseIcon,
            title: "Read again",
            sub: readLabel(link),
            onClick: () => {
              finish("again");
              toast(`The helper reads “${link.title}” again`);
            },
          },
        ]
      : []),
  ];
}

function openLineSheet(link: OutsideLink) {
  const todo = makeTodo({ text: link.line, path: SUBJECT.path, subject: SUBJECT.title });
  void openSheet<string>(link.line, (finish) => (
    <>
      <TodoSheetHeader todo={todo} now={todayIso()} />
      <MenuGroups
        groups={[
          [
            {
              id: "done",
              icon: CheckIcon,
              title: copy.todo.done,
              variant: "primary",
              chevron: true,
              onClick: () => finish("done"),
            },
          ],
          linkRows(link, finish),
          [
            {
              id: "day",
              icon: CalendarDotsIcon,
              title: copy.todo.setDate,
              chevron: true,
              onClick: () => finish("day"),
            },
            {
              id: "edit",
              icon: PencilSimpleIcon,
              title: copy.common.edit,
              chevron: true,
              onClick: () => finish("edit"),
            },
          ],
        ]}
      />
    </>
  ));
}

function openLinkSheet(link: OutsideLink) {
  void openSheet<string>(link.title, (finish) => (
    <>
      <SheetHead title={link.title} context={readLabel(link)} />
      <MenuGroups groups={[linkRows(link, finish)]} />
    </>
  ));
}

function OutsideTodo({ link, slot }: { link: OutsideLink; slot: ChipSlot }) {
  const from = fromLabel(link);
  const muted = link.read ? undefined : "Not read";
  return (
    <TodoRow
      title={link.line}
      tag={slot === "tag" ? (from ?? SUBJECT.title) : SUBJECT.title}
      from={slot === "from" ? [from, muted].filter(Boolean).join(" · ") || undefined : muted}
      start={<Checkbox label={link.line} onCheckedChange={() => {}} />}
      onOpen={() => openLineSheet(link)}
    />
  );
}

export function TodoList({ slot, links }: { slot: ChipSlot; links: OutsideLink[] }) {
  return (
    <MockFrame>
      <PageHeader title={copy.nav.todos} />
      <section>
        <SectionHeader title={copy.nav.today} />
        <List variant="plain">
          {links.map((l) => (
            <OutsideTodo key={l.url} link={l} slot={slot} />
          ))}
        </List>
      </section>
    </MockFrame>
  );
}

export function SubjectPage() {
  return (
    <MockFrame>
      <PageHeader
        onBack={() => {}}
        action={<IconButton icon={DotsThreeIcon} label={copy.notes.options} onClick={() => {}} />}
      />
      <NoteIntro note={SUBJECT} notes={[SUBJECT]} />
      <section>
        <SectionHeader title={copy.found.sections.todo} count={2} />
        <List variant="plain">
          {LINKS.slice(0, 2).map((l) => (
            <OutsideTodo key={l.url} link={l} slot="from" />
          ))}
        </List>
      </section>
      <section>
        <SectionHeader title="Outside links" count={LINKS.length} />
        <List>
          {LINKS.map((l) => (
            <ListRow
              key={l.url}
              icon={l.icon}
              title={l.title}
              sub={`${l.tool} · ${readLabel(l)}`}
              chevron
              onClick={() => openLinkSheet(l)}
            />
          ))}
        </List>
      </section>
    </MockFrame>
  );
}
