import { DotsThreeIcon } from "@phosphor-icons/react";
import type { GoalView } from "@shared/todos/index.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { useGoal } from "@/hooks/use-goal.ts";
import { whenWords } from "@/lib/notes/goal-page.ts";
import { hasLinked } from "@/lib/notes/goal-tabs.ts";
import { GoalBody } from "@/screens/goal/goal-body.tsx";
import { GoalLinks } from "@/screens/goal/goal-links.tsx";
import { openGoalOptions } from "@/screens/goal/open-goal-options.ts";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import styles from "./desktop.module.css";

function GoalPage({ goal }: { goal: GoalView }) {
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

function GoalOptions({ goal }: { goal: GoalView }) {
  return (
    <IconButton
      icon={DotsThreeIcon}
      label={copy.goals.options.open(goal.title)}
      onClick={() => void openGoalOptions(goal)}
    />
  );
}

export function DesktopGoalItem({ path, onBack }: { path: string; onBack?: () => void }) {
  const { goal, retry } = useGoal(path);
  const ready = goal.kind === "ready" ? goal.data : undefined;
  return (
    <>
      <PageHeader
        title={ready?.title}
        sub={ready && whenWords(ready)}
        onBack={onBack}
        action={ready && <GoalOptions goal={ready} />}
      />
      {goal.kind === "loading" && <EmptyState kind="loading" what={copy.goals.whatOne} />}
      {(goal.kind === "error" || goal.kind === "offline") && (
        <EmptyState kind="error" what={copy.goals.whatOne} onRetry={retry} />
      )}
      {goal.kind === "missing" && (
        <EmptyState title={copy.goals.missingTitle} body={copy.goals.missingBody} />
      )}
      {ready && <GoalPage key={ready.path} goal={ready} />}
    </>
  );
}
