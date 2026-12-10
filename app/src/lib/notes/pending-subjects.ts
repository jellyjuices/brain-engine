import type { NewSubject } from "@shared/groups/index.ts";
import { fold } from "@shared/search/index.ts";

let made: NewSubject[] = [];

function same(a: NewSubject, b: NewSubject): boolean {
  return a.type === b.type && fold(a.name) === fold(b.name);
}

function clean(s: NewSubject): NewSubject {
  return { type: s.type, name: s.name.trim().replace(/\s+/g, " ") };
}

export function addPending(subject: NewSubject): void {
  const next = clean(subject);
  if (next.name && !made.some((m) => same(m, next))) made = [...made, next];
}

export function dropPending(subjects: readonly NewSubject[]): void {
  made = made.filter((m) => !subjects.some((s) => same(m, clean(s))));
}

export function resetPending(): void {
  made = [];
}

export function pendingSubjects(proposed: readonly NewSubject[] = []): NewSubject[] {
  const out: NewSubject[] = [];
  for (const s of [...made, ...proposed.map(clean)])
    if (s.name && !out.some((o) => same(o, s))) out.push(s);
  return out;
}
