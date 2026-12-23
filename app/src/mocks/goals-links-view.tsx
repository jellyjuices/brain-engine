import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { Panel } from "@/components/panel/panel.tsx";
import { SubjectCardSection } from "@/components/subject-card/subject-card-section.tsx";
import { kindLook } from "@/lib/notes/kinds.ts";
import { useGoalsMock } from "./goals-context.ts";
import { linksOf, type GoalLink } from "./goals-links.ts";
import type { Goal } from "./goals-types.ts";
import { GOALS_WORDS as W } from "./goals-words.ts";
import styles from "./goals-page.module.css";

function useLinks(goal: Goal) {
  const { goals, ties, open } = useGoalsMock();
  const links = linksOf(goal, goals, ties);
  function opener({ goalId }: GoalLink) {
    return goalId ? () => open(goalId) : undefined;
  }
  return { links, opener };
}

export function LinksPanel({ goal }: { goal: Goal }) {
  const { links, opener } = useLinks(goal);
  if (links.length === 0) return <EmptyState size="sm" title={W.noLinks} />;
  return (
    <Panel label={W.linked}>
      {[...new Set(links.map((link) => link.label))].map((label) => (
        <SubjectCardSection key={label} label={label}>
          {links
            .filter((link) => link.label === label)
            .map((link) => (
              <LinkLine key={link.title} link={link} onOpen={opener(link)} />
            ))}
        </SubjectCardSection>
      ))}
    </Panel>
  );
}

function LinkLine({ link, onOpen }: { link: GoalLink; onOpen?: () => void }) {
  return (
    <p>
      {onOpen ? (
        <button type="button" className={styles.link} onClick={onOpen}>
          {link.title}
        </button>
      ) : (
        <span className={styles.link}>{link.title}</span>
      )}
      {link.note && <span className={styles.linkNote}> · {link.note}</span>}
    </p>
  );
}

export function LinksList({ goal }: { goal: Goal }) {
  const { links, opener } = useLinks(goal);
  if (links.length === 0) return <EmptyState size="sm" title={W.noLinks} />;
  return (
    <List variant="plain" label={W.linked}>
      {links.map((link) => (
        <ListRow
          key={`${link.label} ${link.title}`}
          {...kindLook(link.kind)}
          title={link.title}
          sub={link.note ?? link.label}
          chevron={Boolean(link.goalId)}
          onClick={opener(link)}
        />
      ))}
    </List>
  );
}
