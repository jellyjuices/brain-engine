import { HeartIcon, TargetIcon } from "@/components/icons/phosphor/index.ts";
import type { GoalView } from "@shared/todos/index.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { addGoalTodo } from "@/lib/flows/goals/goal-link-flow.ts";
import { editTarget } from "@/lib/flows/goals/target-flow.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import { editGoalField } from "./edit-goal-field.ts";

export function GoalFirstRows({ goal }: { goal: GoalView }) {
  return (
    <List>
      <ListRow
        icon={HeartIcon}
        title={copy.goals.addWhy}
        onClick={() => void editGoalField(goal, "why")}
      />
      <ListRow
        icon={TargetIcon}
        title={copy.goals.addTarget}
        onClick={() => void editTarget(goal)}
      />
      <ListRow
        icon={kindLook("todo").icon}
        title={copy.goals.todoSheet.title}
        onClick={() => void addGoalTodo(goal.path)}
      />
    </List>
  );
}
