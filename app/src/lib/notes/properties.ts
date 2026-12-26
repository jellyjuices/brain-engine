import { CalendarBlankIcon, type Icon as PhosphorIcon } from "@phosphor-icons/react";
import { copy } from "@/content/index.ts";
import { typeLook } from "./kinds.ts";
import type { StoredNote } from "./model.ts";
import { PRIORITY_ICON, type PriorityPick } from "./priority.ts";
import { goalOf, type ViewTodo } from "./todo-views.ts";
import { whenLabel } from "./when-label.ts";

const GENERAL = "areas/general.md";

export interface Property<Id extends string> {
  id: Id;
  label: string;
  value: string;
  icon: PhosphorIcon;
}

export interface LinkedNote {
  title: string;
  type?: string;
}

export function whenProperty(value: string = copy.common.noDate): Property<"when"> {
  return { id: "when", label: copy.notes.when, value, icon: CalendarBlankIcon };
}

export function linkProperty(link: LinkedNote | undefined): Property<"link"> {
  return {
    id: "link",
    label: copy.notes.linkedTo,
    value: link?.title ?? copy.goals.noLinks,
    icon: typeLook(link?.type).icon,
  };
}

export function priorityProperty(priority: PriorityPick = "normal"): Property<"priority"> {
  return {
    id: "priority",
    label: copy.priority.title,
    value: copy.priority[priority],
    icon: PRIORITY_ICON,
  };
}

function linkOfTodo(todo: ViewTodo, home: StoredNote | undefined): LinkedNote {
  const goal = todo.path === GENERAL ? goalOf(todo) : undefined;
  return goal ? { title: goal, type: "Goal" } : { title: todo.noteTitle, type: home?.type };
}

export function todoProperties(todo: ViewTodo, home: StoredNote | undefined, now: string) {
  const when = whenLabel({ ...todo, waiting: todo.outcome === "waiting" }, now);
  return [
    whenProperty(when?.label),
    linkProperty(linkOfTodo(todo, home)),
    priorityProperty(todo.priority),
  ];
}
