import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import inbox from "@/screens/inbox/inbox.module.css";
import { copy } from "@/content/index.ts";
import type { UnsortedRow } from "./found-check-data.ts";
import { FoundRow } from "./found-row.tsx";

export function UnsortedMock({
  rows,
  onOpen,
  onRetry,
}: {
  rows: UnsortedRow[];
  onOpen: (id: string) => void;
  onRetry: (id: string) => void;
}) {
  return (
    <>
      <PageHeader title={copy.nav.inbox} onBack={() => undefined} />
      <List>
        {rows.map((row) =>
          row.kind === "capture" ? (
            <ListRow
              key={row.id}
              title={row.text}
              end={
                row.guess && (
                  <span role="img" aria-label={copy.sort.hasGuess} className={inbox.guessDot} />
                )
              }
              onClick={() => undefined}
            />
          ) : (
            <FoundRow
              key={row.id}
              source={row}
              onOpen={() => onOpen(row.id)}
              onRetry={() => onRetry(row.id)}
            />
          ),
        )}
      </List>
    </>
  );
}
