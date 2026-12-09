import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { createPortal } from "react-dom";
import {
  type Icon as PhosphorIcon,
  ArrowsLeftRightIcon,
  CalendarDotsIcon,
  CheckIcon,
  HashIcon,
  HourglassIcon,
  InfoIcon,
  MoonStarsIcon,
  PencilSimpleIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { List } from "@/components/list/list.tsx";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { openSheet, type Finish } from "@/components/sheet/open-sheet.tsx";
import { TodoSheetHeader } from "@/components/todo-sheet/todo-sheet-header.tsx";
import { TodoRow, type TodoRowProps } from "@/components/todo-row/todo-row.tsx";
import metaStyles from "@/components/todo-row/todo-row-meta.module.css";
import type { TodoRef } from "@/lib/sync/local-edit.ts";
import { copy } from "@/content/index.ts";
import { LOOK, ORDER, WORDS, type Priority } from "./priority-look.ts";

const NOW = "2026-12-09";

interface Item extends Pick<TodoRowProps, "title" | "tag" | "areas" | "when"> {
  priority: Priority;
}

const ITEMS: Item[] = [
  {
    title: "Send the Northwind invoice",
    tag: "Northwind",
    areas: ["client-work"],
    when: { label: "Mon, Dec 7", status: "overdue" },
    priority: "high",
  },
  {
    title: "Book the dentist for the crown",
    tag: "Health",
    areas: ["health"],
    when: { label: "Today", status: "today" },
    priority: "normal",
  },
  {
    title: "Renew the car insurance",
    tag: "Home",
    areas: ["home"],
    when: { label: "Today", status: "today" },
    priority: "normal",
  },
  {
    title: "Sort the photo backup",
    tag: "Home",
    areas: ["home"],
    when: { label: "Today", status: "today" },
    priority: "low",
  },
];

function todoOf(item: Item): TodoRef {
  const path = `areas/${item.areas?.[0] ?? "general"}.md`;
  const subject = item.tag ?? "General";
  return { text: item.title, path, subject, kind: "todo", ref: `${path}::${item.title}`, due: NOW };
}

function none() {}

function PriorityMark({ priority }: { priority: Priority }) {
  if (priority === "normal") return null;
  const { icon: Glyph, color } = LOOK[priority];
  return (
    <span
      role="img"
      aria-label={WORDS.mark[priority]}
      style={{ display: "inline-flex", order: -1, color }}
    >
      <Glyph weight="bold" style={{ width: "var(--font-size-body-md)", height: "auto" }} />
    </span>
  );
}

function MarkedRow({ item, onMenu }: { item: Item; onMenu: () => void }) {
  const [slot, setSlot] = useState<Element | null>(null);
  const [done, setDone] = useState(false);
  return (
    <div ref={(el) => setSlot(el?.querySelector(`.${metaStyles.meta}`) ?? null)}>
      <TodoRow
        {...item}
        checked={done}
        start={<Checkbox checked={done} label={item.title} onCheckedChange={setDone} />}
        onOpen={onMenu}
        onMenu={onMenu}
      />
      {slot && createPortal(<PriorityMark priority={item.priority} />, slot)}
    </div>
  );
}

function PriorityStep({ item, finish }: { item: Item; finish: Finish<Priority> }) {
  const [step, setStep] = useState<"menu" | "priority">("menu");
  const todo = todoOf(item);
  if (step === "priority")
    return (
      <>
        <TodoSheetHeader
          todo={todo}
          now={NOW}
          title={WORDS.priority}
          onBack={() => setStep("menu")}
        />
        <MenuGroups
          groups={[
            ORDER.map((p) => ({
              id: p,
              icon: LOOK[p].icon,
              title: WORDS[p],
              selected: p === item.priority,
              onClick: () => finish(p),
            })),
          ]}
        />
      </>
    );
  const t = copy.todo;
  const row = (id: string, icon: PhosphorIcon, title: string, chevron = true) => ({
    id,
    icon,
    title,
    chevron,
    onClick: none,
  });
  return (
    <>
      <TodoSheetHeader todo={todo} now={NOW} />
      <MenuGroups
        groups={[
          [{ ...row("done", CheckIcon, t.done), variant: "primary" as const }],
          [
            row("day", CalendarDotsIcon, t.setDate),
            {
              ...row("priority", LOOK[item.priority].icon, WORDS.priority),
              sub: WORDS[item.priority],
              onClick: () => setStep("priority"),
            },
            row("edit", PencilSimpleIcon, copy.common.edit),
            row("hold", HourglassIcon, t.putOnHold),
            row("someday", MoonStarsIcon, t.moveToSomeday, false),
          ],
          [
            row("tags", HashIcon, copy.line.tags),
            row("move-line", ArrowsLeftRightIcon, copy.line.move),
            row("open", InfoIcon, t.getDetails),
          ],
          [{ ...row("drop", TrashIcon, t.archive), variant: "danger" as const }],
        ]}
      />
    </>
  );
}

function TodayMock() {
  const [items, setItems] = useState(ITEMS);
  async function menu(at: number) {
    const item = items[at];
    if (!item) return;
    const picked = await openSheet<Priority>(item.title, (finish) => (
      <PriorityStep item={item} finish={finish} />
    ));
    if (picked)
      setItems((all) => all.map((it, i) => (i === at ? { ...it, priority: picked } : it)));
  }
  return (
    <div style={{ padding: "0 var(--layout-gutter)", minHeight: "100dvh" }}>
      <PageHeader title={copy.nav.todos} glow={false} />
      <List variant="plain">
        {items.map((item, i) => (
          <MarkedRow key={item.title} item={item} onMenu={() => void menu(i)} />
        ))}
      </List>
    </div>
  );
}

const meta = {
  title: "Mocks/Priority",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const A1SheetAndRowMark: Story = {
  name: "A1 Priority step and row mark",
  render: () => <TodayMock />,
};
