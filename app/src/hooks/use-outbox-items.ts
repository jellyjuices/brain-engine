import { useEffect, useState } from "react";
import { list, onOutboxChange, type OutboxItem } from "@/lib/sync/outbox.ts";

function useItems(keep: (item: OutboxItem) => boolean): OutboxItem[] {
  const [items, setItems] = useState<OutboxItem[]>([]);
  useEffect(() => {
    let alive = true;
    function load() {
      void list()
        .catch(() => [])
        .then((rows) => alive && setItems(rows.filter(keep)));
    }
    load();
    const stop = onOutboxChange(load);
    return () => {
      alive = false;
      stop();
    };
  }, [keep]);
  return items;
}

function waiting(item: OutboxItem) {
  return item.refused === undefined;
}

function refused(item: OutboxItem) {
  return item.refused !== undefined;
}

export function useOutboxItems(): OutboxItem[] {
  return useItems(waiting);
}

export function useRefusedItems(): OutboxItem[] {
  return useItems(refused);
}
