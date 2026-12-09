import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { PRIORITY_ORDER } from "@/lib/notes/priority.ts";
import type { TodoStepProps } from "./todo-menu.tsx";
import { TodoSheetHeader } from "./todo-sheet-header.tsx";
import { copy } from "@/content/index.ts";

export function TodoPriorityStep({ todo, now, finish, show }: TodoStepProps) {
  const current = todo.priority ?? "normal";
  return (
    <>
      <TodoSheetHeader
        todo={todo}
        now={now}
        title={copy.priority.title}
        onBack={() => show("menu")}
      />
      <MenuGroups
        groups={[
          PRIORITY_ORDER.map((level) => ({
            id: level,
            title: copy.priority[level],
            selected: level === current,
            onClick: () => finish({ kind: "priority", level }),
          })),
        ]}
      />
    </>
  );
}
