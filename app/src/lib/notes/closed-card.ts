import type { Card } from "./card-types.ts";
import { isLocked, shownName } from "./locks.ts";
import type { StoredNote } from "./model.ts";

export function closedCard(card: Card, notes: readonly StoredNote[]): Card {
  const locked = notes.filter((note) => note.path !== card.subject.path && isLocked(note));
  if (!locked.length) return card;
  const names = new Map(locked.map((note) => [note.path, shownName(note).title]));

  function isOpen({ path }: { path: string }) {
    return !names.has(path);
  }
  function named<T extends { path: string; title: string }>(one: T): T {
    return { ...one, title: names.get(one.path) ?? one.title };
  }

  const { next, ...rest } = card;
  return {
    ...rest,
    ...(next && isOpen(next) && { next }),
    todo: card.todo.filter(isOpen),
    history: card.history.filter(isOpen),
    relations: card.relations.map(named),
    related: card.related.map(named),
  };
}
