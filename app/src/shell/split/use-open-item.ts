import { useState } from "react";

interface Last {
  scope: string;
  picked: string | null;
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

function startsAgain(last: Last, scope: string, picked: string | null): boolean {
  return last.scope !== scope || (last.picked !== null && picked === null);
}

export function useOpenItem<T>(
  items: T[],
  keyOf: (item: T) => string,
  picked: string | null,
  scope: string,
): T | undefined {
  const [last, setLast] = useState<Last>({ scope, picked, key: picked, index: 0 });
  const isNew = startsAgain(last, scope, picked);
  const index = indexOf(items, keyOf, picked, isNew ? null : last);
  const item = items[index];
  const key = item === undefined ? null : keyOf(item);
  if (isNew || last.picked !== picked || last.key !== key || last.index !== index)
    setLast({ scope, picked, key, index });
  return item;
}
