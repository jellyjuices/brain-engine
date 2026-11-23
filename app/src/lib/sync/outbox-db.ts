import { runStore } from "@/lib/storage/db.ts";
import type { Sealed } from "@/lib/lock/vault.ts";
import { STORE } from "@/lib/storage/keys.ts";

export interface Row {
  id: string;
  created_at: string;
  sealed: Sealed;
  refused?: number;
}

const listeners = new Set<() => void>();

export function onOutboxChange(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function changed() {
  return listeners.forEach((fn) => fn());
}

export async function run<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return (await runStore(STORE.outbox, mode, fn)) as T;
}
