import { onLock } from "./vault.ts";

const listeners = new Set<() => void>();
const pages = new Map<string, number>();
let openPath: string | null = null;

function setOpen(path: string | null) {
  if (path === openPath) return;
  openPath = path;
  listeners.forEach((fn) => fn());
}

export function openedNote(): string | null {
  return openPath;
}

export function openNote(path: string) {
  setOpen(path);
}

export function closeNote(path: string) {
  if (path === openPath) setOpen(null);
}

export function showNote(path: string): () => void {
  pages.set(path, (pages.get(path) ?? 0) + 1);
  return () => {
    pages.set(path, (pages.get(path) ?? 1) - 1);
    queueMicrotask(() => {
      if (pages.get(path)) return;
      pages.delete(path);
      closeNote(path);
    });
  };
}

export function subscribeOpened(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

onLock(() => setOpen(null));
