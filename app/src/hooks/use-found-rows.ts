import { foundRows, type Found } from "@/lib/notes/found-rows.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { keepPayloadOf } from "@/lib/sync/group-writes.ts";
import { useGroups } from "./use-groups.ts";
import { useOutboxItems } from "./use-outbox-items.ts";

interface FoundRows {
  rows: Found[];
  older: number;
}

export function useFoundRows(notes: StoredNote[] | null): FoundRows {
  const { data, closed } = useGroups();
  const pending = useOutboxItems().flatMap((item) => keepPayloadOf(item) ?? []);
  const hidden = new Set([
    ...closed.keys(),
    ...[...closed.values()].filter(Boolean),
    ...pending.flatMap((p) => [p.id, ...(p.note ? [p.note] : [])]),
  ]);
  return {
    rows: notes ? foundRows(notes, data, hidden) : [],
    older: data && data.helper !== "off" ? data.older : 0,
  };
}
