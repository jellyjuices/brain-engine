import { fieldsOf, parseTodoLine } from "@shared/line/index.ts";
import type { Card } from "./card-types.ts";
import type { StoredNote } from "./model.ts";
import { buildCard } from "./subject-card.ts";

function isOpenTodo(line: string, text: string): boolean {
  const parsed = parseTodoLine(line);
  return !!parsed && !parsed.done && fieldsOf(parsed).text === text;
}

export function cardBesideTodo(
  notes: StoredNote[],
  home: StoredNote,
  text: string,
  now: string,
): Card {
  const others = home.body.split("\n").filter((line) => !isOpenTodo(line, text));
  return buildCard(notes, { ...home, body: others.join("\n") }, now);
}
