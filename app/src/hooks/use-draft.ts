import { useRef } from "react";
import { DRAFT_MS, storeDraft } from "@/lib/storage/drafts.ts";
import { queueDraft } from "@/lib/sync/draft-writes.ts";
import { flush } from "@/lib/sync/outbox.ts";
import { useOnLeave } from "./use-on-leave.ts";

export function useDraft<T>(
  id: string,
  onLeave: () => void,
  remote?: (value: T) => Record<string, unknown>,
) {
  const timer = useRef<number | undefined>(undefined);
  const waiting = useRef<{ id: string; value: T } | null>(null);

  function store(at: string, value: T, onKept?: () => void) {
    waiting.current = null;
    void storeDraft(at, value).then(() => onKept?.());
    if (remote) void queueDraft(at, remote(value));
  }

  useOnLeave(() => {
    window.clearTimeout(timer.current);
    const unsent = waiting.current;
    if (remote && unsent) {
      store(unsent.id, unsent.value);
      void flush().catch(() => {});
    }
    onLeave();
  });
  return {
    keep(value: T, onKept?: () => void) {
      window.clearTimeout(timer.current);
      waiting.current = { id, value };
      timer.current = window.setTimeout(() => store(id, value, onKept), DRAFT_MS);
    },
    drop() {
      window.clearTimeout(timer.current);
      waiting.current = null;
      void storeDraft(id, null);
      if (remote) void queueDraft(id, null);
    },
  };
}
