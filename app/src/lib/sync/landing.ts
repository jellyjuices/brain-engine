import type { OutboxItem } from "./outbox.ts";

export interface Landing {
  item: OutboxItem;
  path?: string;
}

interface Entry extends Landing {
  epoch: number;
}

const LANDS_IN_INBOX: ReadonlySet<string> = new Set(["inbox", "journal", "voice"]);

const entries = new Map<string, Entry>();
const filed = new Map<string, string>();
const listeners = new Set<() => void>();
let epoch = 0;
let snapshot: Landing[] = [];

function changed() {
  snapshot = [...entries.values()].map(({ item, path }) => ({ item, ...(path && { path }) }));
  listeners.forEach((fn) => fn());
}

export function onLandingChange(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function landing(): Landing[] {
  return snapshot;
}

function answerOf(data: unknown): { saved?: unknown; path?: unknown } {
  return data && typeof data === "object" ? data : {};
}

export function startLanding(item: OutboxItem, data?: unknown) {
  if (!LANDS_IN_INBOX.has(item.kind)) return;
  const { saved, path } = answerOf(data);
  const where = typeof path === "string" ? path : undefined;
  if (saved === "filed") {
    if (where) filed.set(item.id, where);
    return;
  }
  entries.set(item.id, { item, epoch, ...(where && { path: where }) });
  changed();
}

export function filedPath(itemId: string): string | undefined {
  return filed.get(itemId);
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
  filed.clear();
  epoch = 0;
  changed();
}
