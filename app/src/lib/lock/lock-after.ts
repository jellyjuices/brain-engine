import { LOCAL } from "@/lib/storage/keys.ts";

const MINUTE = 60 * 1000;

export const IDLE_LIMIT = 5 * MINUTE;

export const LOCK_AFTER_OPTIONS = [
  { id: "5m", ms: IDLE_LIMIT },
  { id: "1h", ms: 60 * MINUTE },
  { id: "1d", ms: 24 * 60 * MINUTE },
  { id: "never", ms: Number.MAX_SAFE_INTEGER },
] as const;

export type LockAfterId = (typeof LOCK_AFTER_OPTIONS)[number]["id"];

const DEFAULT_LOCK_AFTER: LockAfterId = "5m";
export const HIDDEN_GRACE = 60 * 1000;

export function lockAfter(): LockAfterId {
  const saved = localStorage.getItem(LOCAL.lockAfter);
  return LOCK_AFTER_OPTIONS.find((o) => o.id === saved)?.id ?? DEFAULT_LOCK_AFTER;
}

export function setLockAfter(id: LockAfterId) {
  if (id === DEFAULT_LOCK_AFTER) localStorage.removeItem(LOCAL.lockAfter);
  else localStorage.setItem(LOCAL.lockAfter, id);
}

export function idleLimit(): number {
  return LOCK_AFTER_OPTIONS.find((o) => o.id === lockAfter())!.ms;
}

export function hiddenGrace(): number {
  return lockAfter() === DEFAULT_LOCK_AFTER ? HIDDEN_GRACE : idleLimit();
}
