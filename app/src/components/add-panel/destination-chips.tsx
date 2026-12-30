import styles from "./destination-chips.module.css";
import { AtIcon, CheckIcon, HashIcon, TargetIcon } from "@/components/icons/phosphor/index.ts";
import { Chip } from "@/components/chip/chip.tsx";
import { suggestionTitle, type Suggestion } from "@/lib/notes/mention.ts";
import { keepFocus } from "./keep-focus.ts";
import { copy } from "@/content/index.ts";

export function DestinationChips({
  suggestions,
  picked,
  onToggle,
}: {
  suggestions: Suggestion[];
  picked: string[];
  onToggle: (s: Suggestion) => void;
}) {
  return (
    <div className={styles.destinationChips} role="group" aria-label={copy.sort.homeList}>
      {suggestions.map((s, i) => {
        const title = suggestionTitle(s);
        const on = picked.includes(s.key);
        const goal = s.kind === "goal";
        const offered = goal ? copy.sort.linkGoal : copy.sort.sortTo;
        const chosen = goal ? copy.sort.goalPicked : copy.sort.picked;
        const mark = goal ? TargetIcon : s.kind === "tag" ? HashIcon : AtIcon;
        return (
          <span
            key={s.key}
            className={styles.chip}
            style={{ animationDelay: `calc(${i} * var(--motion-fast) / 2)` }}
            onPointerDown={keepFocus}
            onMouseDown={keepFocus}
          >
            <Chip
              label={title}
              variant="accent"
              icon={on ? CheckIcon : mark}
              ariaLabel={on ? chosen(title) : offered(title)}
              onClick={() => onToggle(s)}
            />
          </span>
        );
      })}
    </div>
  );
}
