import styles from "./add-drawer.module.css";
import { CheckIcon } from "@/components/icons/phosphor/index.ts";
import { Icon } from "@/components/icon/icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PRIORITY_ORDER, type PriorityPick } from "@/lib/notes/priority.ts";
import { keepFocus } from "./keep-focus.ts";
import { copy } from "@/content/index.ts";

export function PriorityPicker({
  value,
  onPick,
}: {
  value: PriorityPick;
  onPick: (priority: PriorityPick) => void;
}) {
  return (
    <div className={styles.priorityPicker} onPointerDown={keepFocus} onMouseDown={keepFocus}>
      <List variant="ghost" label={copy.priority.title}>
        {PRIORITY_ORDER.map((p) => (
          <ListRow
            key={p}
            title={copy.priority[p]}
            end={p === value && <Icon icon={CheckIcon} />}
            onClick={() => onPick(p)}
          />
        ))}
      </List>
    </div>
  );
}
