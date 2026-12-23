import type { Outcome } from "@shared/line/index.ts";
import { splitPrefix, type When } from "@shared/todos/index.ts";
import { todayIso } from "./model.ts";
import { copy } from "@/content/index.ts";
export interface WhenPreview {
  kind: string;
  label: string;
  due?: string;
  outcome?: Outcome;
}

function chipDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(`${iso}T12:00:00`));
}

function preview({ kind, due }: When, word: string, now: string): WhenPreview {
  if (kind === "note") return { kind, label: copy.common.note };
  if (kind === "today") return { kind, label: copy.common.today, due: now };
  if (kind === "someday") return { kind, label: copy.common.someday, outcome: kind };
  if (kind === "waiting") return { kind, label: copy.common.waitingOnSomeone, outcome: kind };
  const date = chipDate(due!);
  return { kind, label: word === "tomorrow" ? `${copy.common.tomorrow}, ${date}` : date, due };
}

export function splitWhen(input: string, now = todayIso()): { when?: WhenPreview; text: string } {
  const { when, text } = splitPrefix(input, now);
  if (!when) return { text };
  const word = input.slice(0, input.indexOf(":")).trim().toLowerCase();
  return { when: preview(when, word, now), text };
}

export function previewWhen(input: string, now = todayIso()): WhenPreview | null {
  if (!input.trim()) return null;
  const { when } = splitWhen(input, now);
  return when ? { kind: when.kind, label: when.label } : { kind: "inbox", label: "Inbox" };
}
