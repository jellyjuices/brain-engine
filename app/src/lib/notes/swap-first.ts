export function swapFirst<T>(all: T[], found: (one: T) => boolean, next: (one: T) => T[]): T[] {
  const at = all.findIndex(found);
  return at === -1 ? all : [...all.slice(0, at), ...next(all[at]!), ...all.slice(at + 1)];
}
