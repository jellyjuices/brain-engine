import { useState } from "react";

interface Last {
  scope: string;
  key: string | null;
  index: number;
}

function indexOf<T>(
  items: T[],
  keyOf: (item: T) => string,
  picked: string | null,
  last: Last | null,
) {
  for (const wanted of [picked, last?.key]) {
    const found = items.findIndex((item) => keyOf(item) === wanted);
    if (found >= 0) return found;
  }
  return Math.max(0, Math.min(last?.index ?? 0, items.length - 1));
}

export function useOpenItem<T>(
  items: T[],
  keyOf: (item: T) => string,
  picked: string | null,
  scope: string,
): T | undefined {
  const [last, setLast] = useState<Last>({ scope, key: picked, index: 0 });
  const index = indexOf(items, keyOf, picked, last.scope === scope ? last : null);
  const item = items[index];
  const key = item === undefined ? null : keyOf(item);
  if (last.scope !== scope || last.key !== key || last.index !== index)
    setLast({ scope, key, index });
  return item;
}
