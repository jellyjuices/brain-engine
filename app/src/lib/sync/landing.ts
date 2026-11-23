import type { OutboxItem } from "./outbox.ts";

interface Entry {
  item: OutboxItem;
  epoch: number;
}

const entries = new Map<string, Entry>();
const listeners = new Set<() => void>();
let epoch = 0;
let snapshot: OutboxItem[] = [];

function changed() {
  snapshot = [...entries.values()].map((e) => e.item);
  listeners.forEach((fn) => fn());
}

export function onLandingChange(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function landing(): OutboxItem[] {
  return snapshot;
}

export function startLanding(item: OutboxItem) {
  entries.set(item.id, { item, epoch });
  changed();
}

export function beginPull(): number {
  return ++epoch;
}

export function endPull(began: number) {
  let any = false;
  for (const [id, e] of entries)
    if (began > e.epoch) {
      entries.delete(id);
      any = true;
    }
  if (any) changed();
}

export function resetLanding() {
  entries.clear();
  epoch = 0;
  changed();
}
