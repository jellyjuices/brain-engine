import type { HelperState } from "@shared/groups/index.ts";
import { fromAsk, type AskLine } from "@/lib/notes/server-search.ts";
import { api } from "./api.ts";

export type Started = { id: string; lines?: AskLine[] } | "none" | null;

export interface AnswerState {
  state: "working" | "done" | "failed";
  answer?: string;
  cites?: string[];
}

const MAX_LINES = 20;
const HELPER_STATES: readonly string[] = ["on", "off", "not answering"];

function isHelperState(value: unknown): value is HelperState {
  return typeof value === "string" && HELPER_STATES.includes(value);
}

export async function loadHelperState(): Promise<HelperState | null> {
  const res = await api<{ helper?: unknown }>("/api/jobs");
  if (!res.ok) return null;
  return isHelperState(res.data?.helper) ? res.data.helper : "off";
}

export async function startAskAnswer(question: string, lines: AskLine[]): Promise<Started> {
  if (lines.length === 0) return "none";
  const sent = lines.slice(0, MAX_LINES);
  const res = await api<{ id?: unknown }>("/api/ask/answer", {
    method: "POST",
    body: { question, lines: sent.map(({ path, line }) => ({ path, line })) },
  });
  if (!res.ok || typeof res.data?.id !== "string") return null;
  return { id: res.data.id, lines: sent };
}

export async function askAndStart(question: string): Promise<Started> {
  const res = await api(`/api/ask?q=${encodeURIComponent(question)}`);
  if (!res.ok) return null;
  return startAskAnswer(question, fromAsk(question, res.data).lines ?? []);
}

export async function startChangesAnswer(path: string): Promise<Started> {
  const res = await api<{ id?: unknown }>("/api/changes/answer", {
    method: "POST",
    body: { path },
  });
  if (!res.ok || typeof res.data?.id !== "string") return null;
  return { id: res.data.id };
}

export async function readAskAnswer(id: string): Promise<AnswerState | null> {
  const res = await api<AnswerState>(`/api/ask/answer?id=${encodeURIComponent(id)}`);
  if (!res.ok) return null;
  return res.data;
}
