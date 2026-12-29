import { PageHeader } from "@/components/page-header/page-header.tsx";
import { useGoal } from "@/hooks/use-goal.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { whenWords } from "@/lib/notes/goal-page.ts";
import { GoalBody } from "./goal-body.tsx";
import { GoalEdit } from "./goal-edit.tsx";
import { GoalOptionsButton } from "./goal-options-button.tsx";
import { GoalStates } from "./goal-states.tsx";

function GoalRead({ path }: { path: string }) {
  const { goal, retry } = useGoal(path);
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

export function GoalScreen() {
  const { rest: path, params } = useRoute();
  return params.has("edit") ? <GoalEdit key={path} path={path} /> : <GoalRead path={path} />;
}
