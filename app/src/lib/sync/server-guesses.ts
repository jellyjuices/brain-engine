import { onLock } from "@/lib/lock/vault.ts";
import { api } from "./api.ts";

interface UnsortedRows {
  items: { kind: string; path: string; guess?: { into?: unknown } }[];
}

const NONE: ReadonlyMap<string, string> = new Map();
let guesses = NONE;
const listeners = new Set<() => void>();

function publish(next: ReadonlyMap<string, string>) {
  guesses = next;
  listeners.forEach((fn) => fn());
}

export function onServerGuessesChange(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function serverGuesses(): ReadonlyMap<string, string> {
  return guesses;
}

export function resetServerGuesses() {
  publish(NONE);
}
onLock(resetServerGuesses);

function isRows(data: unknown): data is UnsortedRows {
  return Array.isArray((data as Partial<UnsortedRows> | null)?.items);
}

export async function loadServerGuesses(): Promise<void> {
  const res = await api<UnsortedRows>("/api/unsorted").catch(() => null);
  if (!res?.ok || !isRows(res.data)) return;
  const known = res.data.items.flatMap((i): [string, string][] => {
    const into = i.guess?.into;
    return i.kind === "capture" && typeof into === "string" ? [[i.path, into]] : [];
  });
  publish(new Map(known));
}
