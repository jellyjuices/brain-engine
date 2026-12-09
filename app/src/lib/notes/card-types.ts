import type { TodoFields } from "@shared/line/index.ts";
import type { CardLine, CardRelation } from "@shared/card/index.ts";

export type { CardLine, CardRelation };

export interface CardTodo extends Pick<TodoFields, "text" | "due" | "every" | "priority"> {
  path: string;
  noteTitle: string;
  ref?: string;
}
export interface CardSummary {
  path: string;
  title: string;
  type?: string;
  description: string;
}
export interface Card {
  subject: CardSummary;
  todo: CardTodo[];
  next?: { date: string; text: string; path: string };
  history: CardLine[];
  relations: CardRelation[];
  related: CardSummary[];
}
