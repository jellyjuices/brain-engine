import { CheckIcon } from "@/components/icons/phosphor/index.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";

export interface SetupRow {
  title: string;
  value: string;
  done: boolean;
  onOpen: () => void;
}

export function SetupRows({ rows }: { rows: SetupRow[] }) {
  return (
    <List label={copy.setup.endRows}>
      {rows.map(({ title, value, done, onOpen }) => (
        <ListRow
          key={title}
          title={title}
          sub={value}
          end={done && <CheckIcon aria-label={copy.common.done} />}
          chevron={!done}
          onClick={done ? undefined : onOpen}
        />
      ))}
    </List>
  );
}
