import { DotsThreeIcon } from "@/components/icons/phosphor/index.ts";
import type { GoalView } from "@shared/todos/index.ts";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { copy } from "@/content/index.ts";
import { openGoalOptions } from "./open-goal-options.ts";

export function GoalOptionsButton({ goal }: { goal: GoalView }) {
  return (
    <IconButton
      icon={DotsThreeIcon}
      label={copy.goals.options.open(goal.title)}
      onClick={() => void openGoalOptions(goal)}
    />
  );
}
