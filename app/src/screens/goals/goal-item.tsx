import type { GoalView } from "@shared/todos/index.ts";
import { NoteLock } from "@/components/note-lock/note-lock.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { useGoal } from "@/hooks/use-goal.ts";
import { whenWords } from "@/lib/notes/goal-page.ts";
import { hasLinked } from "@/lib/notes/goal-tabs.ts";
import { GoalBody } from "@/screens/goal/goal-body.tsx";
import { GoalLinks } from "@/screens/goal/goal-links.tsx";
import { GoalOptionsButton } from "@/screens/goal/goal-options-button.tsx";
import { GoalStates } from "@/screens/goal/goal-states.tsx";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import styles from "./goals.module.css";

function GoalColumns({ goal }: { goal: GoalView }) {
  const { roomy } = useDesktopLayout();
  if (!roomy || !hasLinked(goal)) return <GoalBody goal={goal} />;
  return (
    <div className={styles.beside}>
      <GoalBody goal={goal} linkedBeside />
      <aside className={styles.column}>
        <SectionHeader size="sm" title={copy.goals.linksLabel} />
        <GoalLinks goal={goal} />
      </aside>
    </div>
  );
}

interface GoalItemProps {
  path: string;
  onBack?: () => void;
}

export function GoalItem(props: GoalItemProps) {
  return (
    <NoteLock {...props}>
      <OpenGoalItem {...props} />
    </NoteLock>
  );
}

function OpenGoalItem({ path, onBack }: GoalItemProps) {
  const { goal, retry } = useGoal(path);
  const ready = goal.kind === "ready" ? goal.data : undefined;
  return (
    <>
      <PageHeader
        title={ready?.title}
        sub={ready && whenWords(ready)}
        areas={ready?.areas}
        onBack={onBack}
        action={ready && <GoalOptionsButton goal={ready} />}
      />
      <GoalStates goal={goal} retry={retry} />
      {ready && <GoalColumns key={ready.path} goal={ready} />}
    </>
  );
}
