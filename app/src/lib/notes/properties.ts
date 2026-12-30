import { CalendarBlankIcon, type Icon as PhosphorIcon } from "@/components/icons/phosphor/index.ts";
import { linkLabel } from "@shared/todos/index.ts";
import { copy } from "@/content/index.ts";
import { typeLook } from "./kinds.ts";
import type { EditField, EditValues } from "./edit-draft.ts";
import { shownTitle } from "./locks.ts";
import { extractLinks, longDate, type StoredNote } from "./model.ts";
import { hasPriorityMark, PRIORITY_ICON, type PriorityPick } from "./priority.ts";
import type { ViewTodo } from "./todo-views.ts";
import { whenLabel } from "./when-label.ts";

const GENERAL = "areas/general.md";

export interface Property<Id extends string> {
  id: Id;
  label: string;
  value: string;
  icon: PhosphorIcon;
}

export interface LinkedNote {
  path?: string;
  title: string;
  type?: string;
}

const WHEN_WORDS: Record<string, string> = {
  today: copy.common.today,
  someday: copy.common.someday,
  waiting: copy.common.onHold,
};

export function whenText(when: string | undefined): string {
  if (!when) return copy.common.noDate;
  return WHEN_WORDS[when] ?? longDate(when);
}

function whenProperty(value: string = copy.common.noDate): Property<"when"> {
  return { id: "when", label: copy.notes.when, value, icon: CalendarBlankIcon };
}

function linkProperty(link: LinkedNote | undefined): Property<"link"> {
  return {
    id: "link",
    label: copy.notes.linkedTo,
    value: link ? shownTitle(link.title) : copy.goals.noLinks,
    icon: typeLook(link?.type).icon,
  };
}

function priorityProperty(priority: PriorityPick = "normal"): Property<"priority"> {
  return {
    id: "priority",
    label: copy.priority.title,
    value: copy.priority[priority],
    icon: PRIORITY_ICON,
  };
}

const EDIT_PROPERTIES: Record<EditField, (values: EditValues) => Property<EditField>> = {
  when: ({ when }) => whenProperty(whenText(when)),
  link: ({ link }) => linkProperty(link),
  priority: ({ priority }) => priorityProperty(priority),
};

export function editProperty(id: EditField, values: EditValues): Property<EditField> {
  return EDIT_PROPERTIES[id](values);
}

export function todoSub({ when, priority }: EditValues): string {
  return [whenText(when), hasPriorityMark(priority) && copy.priority[priority]]
    .filter(Boolean)
    .join(" · ");
}

export function linkOfTodo(
  todo: Pick<ViewTodo, "path" | "noteTitle" | "toward">,
  home: StoredNote | undefined,
): LinkedNote {
  const goal = todo.path === GENERAL ? todo.toward?.[0] : undefined;
  if (!goal) return { path: todo.path, title: todo.noteTitle, type: home?.type };
  return { path: extractLinks(todo.path, goal)[0], title: linkLabel(goal), type: "Goal" };
}

export function todoProperties(todo: ViewTodo, home: StoredNote | undefined, now: string) {
  const when = whenLabel({ ...todo, waiting: todo.outcome === "waiting" }, now);
  return [
    whenProperty(when?.label),
    linkProperty(linkOfTodo(todo, home)),
    priorityProperty(todo.priority),
  ];
}
