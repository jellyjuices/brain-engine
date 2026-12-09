import type { TodoFields } from "@shared/line/index.ts";

export interface CardTodo extends Pick<TodoFields, "text" | "due" | "every" | "priority"> {
  path: string;
  noteTitle: string;
  ref?: string;
}
export interface CardLine {
  date: string;
  text: string;
  path: string;
}
export interface CardRelation {
  direction: "out" | "in";
  path: string;
  title: string;
  role?: string;
  heading: string;
  time?: string;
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
