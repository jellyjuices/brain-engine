import { isDay } from "./dates.ts";

const CLOSED = ["decided", "dropped"];

export function decideByOf(
  type: unknown,
  meta: Record<string, unknown>,
  title: string,
): { text: string; due: string } | undefined {
  if (type !== "Decision" || CLOSED.includes(String(meta.status))) return undefined;
  const due = String(meta.decide_by ?? "").slice(0, 10);
  return isDay(due) ? { text: `Decide: ${title}`, due } : undefined;
}
