import { PageHeader } from "@/components/page-header/page-header.tsx";
import { useGoal } from "@/hooks/use-goal.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { whenWords } from "@/lib/notes/goal-page.ts";
import { GoalBody } from "./goal-body.tsx";
import { GoalOptionsButton } from "./goal-options-button.tsx";
import { GoalStates } from "./goal-states.tsx";

export function GoalScreen() {
  const { rest } = useRoute();
  const { goal, retry } = useGoal(rest);
  const ready = goal.kind === "ready" ? goal.data : undefined;
  return (
    <>
      <PageHeader
        title={ready?.title}
        kicker={ready && whenWords(ready)}
        fallback="/goals"
        areas={ready?.areas}
        action={ready && <GoalOptionsButton goal={ready} />}
      />
      <GoalStates goal={goal} retry={retry} />
      {ready && <GoalBody key={ready.path} goal={ready} />}
    </>
  );
}
