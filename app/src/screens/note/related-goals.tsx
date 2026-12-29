import { Chip } from "@/components/chip/chip.tsx";
import { Chips } from "@/components/chip/chips.tsx";
import type { GoalChip } from "@/lib/notes/goals.ts";
import { shownTitle } from "@/lib/notes/locks.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { go } from "@/lib/platform/router.ts";
import styles from "./note.module.css";
import { copy } from "@/content/index.ts";

export function RelatedGoals({ goals }: { goals: GoalChip[] }) {
  if (goals.length === 0) return null;
  return (
    <section className={styles.goals} aria-label={copy.goals.title}>
      <Chips>
        {goals.map((goal) => (
          <Chip
            key={goal.path}
            label={shownTitle(goal.title)}
            areas={goal.areas}
            onClick={() => go(noteHref(goal.path))}
          />
        ))}
      </Chips>
    </section>
  );
}
