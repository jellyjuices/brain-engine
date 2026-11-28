export function sortQueue<T extends { path: string }>(items: T[], startPath: string): T[] {
  const from = items.findIndex((i) => i.path === startPath);
  if (from < 0) return items;
  return [...items.slice(from), ...items.slice(0, from)];
}
