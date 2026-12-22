import { dayLabel, newId, TODAY } from "./goals-dates.ts";
import type { CountLine, Line, LineKind, MovingLine, StepLine } from "./goals-types.ts";
import { GOALS_WORDS as W, SHEET_WORDS as S } from "./goals-words.ts";

export interface LineReading {
  now?: string;
  next?: string;
  sub?: string;
}

function lift(value: StepLine["now"]) {
  return value && `${value.weight} lb × ${value.reps}`;
}

function movement({ before, now, unit }: MovingLine) {
  if (!before || before.value === now) return undefined;
  const amount = `${Math.abs(now - before.value)} ${unit}`;
  return W.change(now > before.value ? W.up : W.down, amount, dayLabel(before.date));
}

export function isCount(line: Line): line is CountLine {
  return line.kind === "count" || line.kind === "rate";
}

export function needsNext(line: Line) {
  if (isCount(line)) return line.done >= line.total;
  return (line.kind === "step" || line.kind === "moving") && line.next === undefined;
}

function countSub(line: CountLine) {
  return [line.note, line.by && W.by(dayLabel(line.by))].filter(Boolean).join(" · ");
}

export function readLine(line: Line): LineReading {
  const waiting = needsNext(line) ? W.setNext : undefined;
  if (isCount(line))
    return { now: `${line.done} of ${line.total} ${line.unit}`, sub: waiting ?? countSub(line) };
  if (line.kind === "step")
    return { now: lift(line.now), next: lift(line.next), sub: waiting ?? line.note };
  if (line.kind === "moving")
    return {
      now: `${line.now} ${line.unit}`,
      next: line.next === undefined ? undefined : `${line.next} ${line.unit}`,
      sub: waiting ?? [movement(line), line.note].filter(Boolean).join(" · "),
    };
  if (line.kind === "period")
    return {
      now: W.since(dayLabel(line.from)),
      sub: line.until ? W.lookBackOn(dayLabel(line.until)) : W.setLookBack,
    };
  return { sub: line.kind === "see" ? W.see : W.act };
}

export function markText(line: Line) {
  const { next } = readLine(line);
  if (isCount(line)) return `${line.name}: ${line.done + 1} of ${line.total} ${line.unit}`;
  return next ? `${line.name} ${next}` : line.name;
}

export function askWords(line: Line): { title: string; yes: string } {
  if (isCount(line)) return { title: S.oneMore(line.name), yes: S.addOne };
  if (line.kind === "see") return { title: S.confirm(line.name), yes: S.yesSee };
  if (line.kind === "act") return { title: S.confirm(line.name), yes: S.yesDo };
  if (line.kind === "period") return { title: line.name, yes: S.lookBackNow };
  return { title: S.confirm(markText(line)), yes: S.yesHit };
}

export function hitLine(line: Line): Line | undefined {
  if (isCount(line)) return { ...line, done: line.done + 1 };
  if (line.kind === "step") return { ...line, now: line.next, next: undefined };
  if (line.kind === "moving")
    return {
      ...line,
      now: line.next ?? line.now,
      next: undefined,
      before: { value: line.now, date: TODAY },
    };
  return undefined;
}

export function nextGuess(line: Line): [string, string] {
  if (line.kind === "step")
    return [String((line.now?.weight ?? 0) + 10), String(line.now?.reps ?? 8)];
  if (isCount(line)) return [String(line.total * 2), ""];
  return ["", ""];
}

export function nextLine(line: Line, first: string, second: string): Line | null {
  const amount = Number(first);
  const words = first.trim();
  if (line.kind === "see" || line.kind === "act")
    return words ? { ...line, id: newId(), name: words, note: undefined } : null;
  if (!(amount > 0)) return null;
  if (line.kind === "step")
    return Number(second) > 0 ? { ...line, next: { weight: amount, reps: Number(second) } } : null;
  if (isCount(line)) return amount > line.done ? { ...line, total: amount, by: undefined } : null;
  return line.kind === "moving" ? { ...line, next: amount } : null;
}

export interface MarkDraft {
  name: string;
  now: string;
  next: string;
  unit: string;
}

export function draftLine(kind: LineKind, draft: MarkDraft): Line | null {
  const base = { id: newId(), name: draft.name.trim() };
  const now = Number(draft.now);
  const next = Number(draft.next);
  if (!base.name) return null;
  if (kind === "see" || kind === "act") return { ...base, kind };
  if (kind === "period") return { ...base, kind, from: TODAY };
  if (!(next > 0)) return null;
  if (kind === "step") {
    const reps = Number(draft.unit) || 1;
    return {
      ...base,
      kind,
      now: now > 0 ? { weight: now, reps } : undefined,
      next: { weight: next, reps },
    };
  }
  if (kind === "moving")
    return now > 0 ? { ...base, kind, unit: draft.unit.trim(), now, next } : null;
  return { ...base, kind, unit: draft.unit.trim(), done: 0, total: next };
}
