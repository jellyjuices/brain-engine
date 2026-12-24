import type { CardLine, CardRelation, CardTodo } from "@shared/card/index.ts";

export type { CardLine, CardRelation, CardTodo };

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
