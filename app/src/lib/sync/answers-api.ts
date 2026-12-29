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

interface AnswersReply {
  notes: AnswerNote[];
  inbox?: number;
}

async function fetchReply(): Promise<Loaded<AnswersReply>> {
  const res = await api<Partial<AnswersReply>>("/api/intake/answers");
  if (!res.ok) return failed(res);
  const { notes, inbox } = res.data;
  return Array.isArray(notes) ? { kind: "ready", data: { notes, inbox } } : { kind: "error" };
}

export async function fetchAnswers(): Promise<Loaded<AnswerNote[]>> {
  const read = await fetchReply();
  return read.kind === "ready" ? { kind: "ready", data: read.data.notes } : read;
}

export async function fetchAnswerCount(): Promise<Loaded<number>> {
  const read = await fetchReply();
  if (read.kind !== "ready") return read;
  const { notes, inbox = 0 } = read.data;
  return { kind: "ready", data: notes.reduce((sum, { answers }) => sum + answers.length, inbox) };
}
