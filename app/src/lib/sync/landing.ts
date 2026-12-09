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

const MISSED_PULLS = 2;

export function forgetLanded(ids: ReadonlySet<string>) {
  let any = false;
  for (const id of ids) any = entries.delete(id) || any;
  if (any) changed();
}

export function endPull(began: number) {
  let any = false;
  for (const [id, e] of entries)
    if (began - e.epoch > MISSED_PULLS) {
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
