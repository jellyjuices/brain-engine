import { Markdown } from "@/components/markdown/markdown.tsx";
import type { GoalView } from "@shared/todos/index.ts";
import { decisionLinks } from "@/lib/notes/goals.ts";
import { GoalFreeText } from "./goal-free-text.tsx";
import { GoalLinkList } from "./goal-link-list.tsx";
import { GoalSection } from "./goal-section.tsx";
import styles from "./goal.module.css";
import { copy } from "@/content/index.ts";

export function GoalLinks({ goal }: { goal: GoalView }) {
  return (
    <>
      <GoalLinkList title={copy.goals.decisions} links={decisionLinks(goal)} />
      <GoalLinkList title={copy.goals.projects} links={goal.projects} />
      <GoalLinkList title={copy.goals.people} links={goal.people} />
      <GoalLinkList title={copy.goals.groups} links={goal.groups} />
      <GoalLinkList title={copy.goals.topics} links={goal.topics} />
      <GoalLinkList title={copy.notes.related} links={goal.related} />
      <GoalFreeText goal={goal} />
      {goal.notes.trim() && (
        <GoalSection title={copy.notes.notes}>
          <div className={styles.notes}>
            <Markdown src={goal.notes} path={goal.path} />
          </div>
        </GoalSection>
      )}
    </>
  );
}
