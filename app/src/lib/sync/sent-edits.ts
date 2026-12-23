import type { OutboxItem } from "./outbox.ts";

const KEEP = 50;

export function sentEdits(isEdit: (kind: string) => boolean) {
  let fetches = 0;
  let sent: { item: OutboxItem; fetches: number }[] = [];

  return {
    remember(item: OutboxItem) {
      if (isEdit(item.kind)) sent = [...sent, { item, fetches }].slice(-KEEP);
    },
    forget(id: string) {
      sent = sent.filter((edit) => edit.item.id !== id);
    },
    begin() {
      return ++fetches;
    },
    end(began: number) {
      sent = sent.filter((edit) => edit.fetches >= began);
    },
    withWaiting(waiting: OutboxItem[]): OutboxItem[] {
      const items = [...sent.map((edit) => edit.item), ...waiting];
      return [...new Map(items.map((item) => [item.id, item])).values()].filter((item) =>
        isEdit(item.kind),
      );
    },
  };
}
