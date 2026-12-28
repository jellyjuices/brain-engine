import { ListRow } from "@/components/list/list-row.tsx";
import { findOlder } from "@/lib/flows/inbox/found-flow.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import { copy } from "@/content/index.ts";

export function OlderRow({ count }: { count: number }) {
  const { busy, run } = useGuarded();
  return (
    <ListRow
      {...kindLook("intake")}
      title={copy.found.older(count)}
      busy={busy}
      onClick={() => void run(findOlder)}
    />
  );
}
