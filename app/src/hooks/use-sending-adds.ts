import { useEffect, useSyncExternalStore } from "react";
import type { StoredNote } from "@/lib/notes/model.ts";
import { forgetLanded, landing, onLandingChange } from "@/lib/sync/landing.ts";
import type { OutboxItem } from "@/lib/sync/outbox.ts";
import { useOutboxItems } from "./use-outbox-items.ts";

export interface SendingAdds {
  waiting: OutboxItem[];
  landed: OutboxItem[];
}

export function useSendingAdds(notes: StoredNote[] | null): SendingAdds {
  const waiting = useOutboxItems().filter((item) => item.kind === "inbox");
  const sent = useSyncExternalStore(onLandingChange, landing);
  const seen = new Set(notes?.map((n) => n.meta.client_id).filter(Boolean));
  const queuedIds = new Set(waiting.map((i) => i.id));
  const landed = sent.filter((i) => i.kind === "inbox" && !seen.has(i.id) && !queuedIds.has(i.id));
  const arrived = sent
    .filter((i) => seen.has(i.id))
    .map((i) => i.id)
    .join(",");
  useEffect(() => {
    if (arrived) forgetLanded(new Set(arrived.split(",")));
  }, [arrived]);
  return { waiting, landed };
}
