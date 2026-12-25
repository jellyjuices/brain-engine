import styles from "./tab-bar.module.css";
import { AddPanel } from "@/components/add-panel/add-panel.tsx";
import { BRAIN, FIND, GOALS, TODOS } from "@/shell/places.ts";
import { PlaceLink } from "@/shell/place-link/place-link.tsx";
import { copy } from "@/content/index.ts";

export function TabBar({ shown = true }: { shown?: boolean }) {
  return (
    <nav
      className={shown ? styles.tabbar : styles.isAway}
      role={shown ? undefined : "none"}
      aria-label={shown ? copy.nav.main : undefined}
    >
      {shown && <PlaceLink place={TODOS} variant="tab" />}
      {shown && <PlaceLink place={GOALS} variant="tab" />}
      <AddPanel layout={shown ? "tab" : "page"} />
      {shown && <PlaceLink place={FIND} variant="tab" />}
      {shown && <PlaceLink place={BRAIN} variant="tab" />}
    </nav>
  );
}
