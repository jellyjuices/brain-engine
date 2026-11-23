import { List } from "@/components/list/list.tsx";
import { Markdown } from "@/components/markdown/markdown.tsx";
import { SubgoalLink } from "@/components/subgoal-link/subgoal-link.tsx";
import { TimelineEntry } from "@/components/timeline-entry/timeline-entry.tsx";
import type { GoalView } from "@shared/todos/index.ts";
import { decisionLinks } from "@/lib/notes/goals.ts";
import { niceDate, noteHref } from "@/lib/notes/model.ts";
import { plainText } from "@/lib/notes/search.ts";
import { go } from "@/lib/platform/router.ts";
import { GoalLinkList } from "./goal-link-list.tsx";
import { GoalSection } from "./goal-section.tsx";
import styles from "./goal.module.css";
import { copy } from "@/content/index.ts";

export function GoalLinks({ goal }: { goal: GoalView }) {
  return (
    <>
      {goal.subgoals.length > 0 && (
        <GoalSection title={copy.goals.subgoals}>
          <div className={styles.subs}>
            {goal.subgoals.map((sub) => (
              <SubgoalLink key={sub.path} goal={sub} />
            ))}
          </div>
        </GoalSection>
      )}
      {goal.wins.length > 0 && (
        <GoalSection title={copy.goals.wins} count={goal.wins.length}>
          <List variant="plain">
            {goal.wins.map((win) => (
              <TimelineEntry
                key={`${win.path}::${win.text}`}
                date={win.date ?? ""}
                dateLabel={win.date ? niceDate(win.date) : ""}
                kind={copy.goals.win}
                text={plainText(win.text)}
                onOpen={win.path === goal.path ? undefined : () => go(noteHref(win.path))}
              />
            ))}
          </List>
        </GoalSection>
      )}
      <GoalLinkList title={copy.goals.decisions} links={decisionLinks(goal)} />
      <GoalLinkList title={copy.goals.projects} links={goal.projects} />
      <GoalLinkList title={copy.goals.people} links={goal.people} />
      <GoalLinkList title={copy.goals.groups} links={goal.groups} />
      <GoalLinkList title={copy.goals.topics} links={goal.topics} />
      <GoalLinkList title={copy.notes.related} links={goal.related} />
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
