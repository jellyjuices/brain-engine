import { PlusIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { longDate } from "@/lib/notes/model.ts";
import type { Win } from "@/lib/notes/wins.ts";
import { WINS_LOOK } from "./wins-look.ts";

export function AddWinButton({ onAdd }: { onAdd: () => void }) {
  return (
    <Button variant="secondary" icon={PlusIcon} onClick={onAdd}>
      {copy.notes.wins.add}
    </Button>
  );
}

export function WinList({ wins }: { wins: Win[] }) {
  if (!wins.length) return <EmptyState title={copy.notes.wins.none} />;
  return (
    <List>
      {wins.map((win, at) => (
        <ListRow
          key={`${win.date}:${win.text}:${wins.length - at}`}
          {...WINS_LOOK}
          title={win.text}
          sub={longDate(win.date)}
        />
      ))}
    </List>
  );
}
