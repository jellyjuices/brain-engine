import type { GoalView } from "@shared/todos/index.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { Panel } from "@/components/panel/panel.tsx";
import { NoteLink } from "@/components/subject-card/note-link.tsx";
import { SubjectCardSection } from "@/components/subject-card/subject-card-section.tsx";
import { copy } from "@/content/index.ts";
import { hasLinked, linkGroups } from "@/lib/notes/goal-tabs.ts";
import { GoalFreeText } from "./goal-free-text.tsx";

export function GoalLinks({ goal }: { goal: GoalView }) {
  if (!hasLinked(goal)) return <EmptyState size="sm" title={copy.goals.noLinks} />;
  const groups = linkGroups(goal);
  return (
    <>
      {groups.length > 0 && (
        <Panel label={copy.goals.linksLabel}>
          {groups.map(({ label, links }) => (
            <SubjectCardSection key={label} label={label}>
              {links.map((link) => (
                <NoteLink key={link.path} line={link} />
              ))}
            </SubjectCardSection>
          ))}
        </Panel>
      )}
      <GoalFreeText goal={goal} />
    </>
  );
}
