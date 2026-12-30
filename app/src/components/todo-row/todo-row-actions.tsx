import clsx from "clsx";
import {
  CalendarDotsIcon,
  TrashIcon,
  type Icon as PhosphorIcon,
} from "@/components/icons/phosphor/index.ts";
import type { Ref } from "react";
import styles from "./todo-row.module.css";
import { copy } from "@/content/index.ts";

export type TodoRowAction = {
  id: string;
  label: string;
  icon: PhosphorIcon;
  side: "start" | "end";
  tone: "sort" | "delete";
  onSelect: () => void;
};

export function doNowAction(onSelect: () => void): TodoRowAction {
  return {
    id: "doNow",
    label: copy.common.today,
    icon: CalendarDotsIcon,
    side: "start",
    tone: "sort",
    onSelect,
  };
}

export function deleteAction(onSelect: () => void): TodoRowAction {
  return {
    id: "delete",
    label: copy.common.delete,
    icon: TrashIcon,
    side: "end",
    tone: "delete",
    onSelect,
  };
}

export type TodoRowActionsProps = {
  actions: TodoRowAction[];
  side: TodoRowAction["side"];
  ref: Ref<HTMLDivElement>;
  onFocus: () => void;
  onRun: (fn: () => void) => void;
};

const tones = {
  sort: styles.actionSort,
  delete: styles.actionDelete,
} satisfies Record<TodoRowAction["tone"], string | undefined>;

export function TodoRowActions({ actions, side, ref, onFocus, onRun }: TodoRowActionsProps) {
  return (
    <div
      ref={ref}
      className={clsx(styles.actions, side === "start" ? styles.trayStart : styles.trayEnd)}
    >
      {actions.map(({ id, label, icon: ActionIcon, tone, onSelect }) => (
        <button
          key={id}
          type="button"
          className={clsx(styles.action, tones[tone])}
          onFocus={onFocus}
          onClick={() => onRun(onSelect)}
        >
          <span className={styles.actionInner}>
            <ActionIcon aria-hidden />
            {label}
          </span>
        </button>
      ))}
    </div>
  );
}
