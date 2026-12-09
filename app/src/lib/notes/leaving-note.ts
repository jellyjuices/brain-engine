let leaving: string | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

export function markLeaving(path: string) {
  leaving = path;
  notify();
}

export function clearLeaving(path: string) {
  if (leaving !== path) return;
  leaving = null;
  notify();
}

export function isLeaving(path: string): boolean {
  return leaving === path;
}

export function subscribeLeaving(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
