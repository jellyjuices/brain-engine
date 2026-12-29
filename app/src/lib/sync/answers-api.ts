import { api } from "./api.ts";
import { failed, type Loaded } from "./loaded.ts";

export interface AnswerLine {
  id: string;
  date: string;
  text: string;
  quote?: string;
  raw?: string;
}

export interface Answer {
  newest: AnswerLine;
  older: AnswerLine[];
}

export interface AnswerNote {
  path: string;
  title: string;
  answers: Answer[];
}

export function countAnswers(notes: AnswerNote[]): number {
  return notes.reduce((sum, { answers }) => sum + answers.length, 0);
}

export async function fetchAnswers(): Promise<Loaded<AnswerNote[]>> {
  const res = await api<{ notes?: AnswerNote[] }>("/api/intake/answers");
  if (!res.ok) return failed(res);
  return Array.isArray(res.data.notes)
    ? { kind: "ready", data: res.data.notes }
    : { kind: "error" };
}
