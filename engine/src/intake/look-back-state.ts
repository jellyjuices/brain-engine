import { readNote, writeNote } from "../core/files.ts";
import type { Meta } from "../core/notes.ts";
import { lensPath } from "./lenses.ts";
import type { Answer, LensLine } from "./lens-lines.ts";

export interface LookBackState {
  looked?: string;
  held: number;
  skipped: number;
  settled: boolean;
  hard: boolean;
}

export type LookBackResult = Answer | "skipped";

const FIELD = "look_back";
const UNTOUCHED: LookBackState = { held: 0, skipped: 0, settled: false, hard: false };
const YEAR = 12;
const HOLDS_TO_SETTLE = 2;

const WAITS: Record<string, number[]> = {
  now: [6, 12, 24],
  day: [6, 12, 24],
  people: [12, 24, 48],
  wellbeing: [12, 24, 48],
  mindset: [12, 24, 48],
  future: [12, 24, 48],
  values: [24],
  story: [24],
  identity: [24],
};

const isMap = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === "object" && !Array.isArray(v);

export function stateIn(meta: Meta, id: string): LookBackState {
  const all = meta[FIELD];
  const kept = isMap(all) ? all[id] : undefined;
  return isMap(kept) ? { ...UNTOUCHED, ...(kept as Partial<LookBackState>) } : { ...UNTOUCHED };
}

function written(state: LookBackState): Record<string, unknown> {
  return Object.fromEntries(Object.entries(state).filter(([, v]) => Boolean(v)));
}

function writeState(root: string, line: LensLine, state: LookBackState): void {
  const path = lensPath(line.lens);
  const note = readNote(root, path);
  const all = note.meta[FIELD];
  writeNote(root, path, { ...note.meta, [FIELD]: { ...(isMap(all) ? all : {}), [line.id]: written(state) } }, note.body);
}

const holdsForGood = (lens: string) => WAITS[lens]?.length === 1;

export function nextState(state: LookBackState, lens: string, result: LookBackResult, date: string): LookBackState {
  if (result === "changed") return { ...UNTOUCHED, hard: state.hard, looked: date };
  if (state.looked === date) return state;
  const held = state.held + (result === "held" ? 1 : 0);
  const skipped = state.skipped + (result === "skipped" ? 1 : 0);
  return { ...state, looked: date, held, skipped, settled: state.settled || held >= HOLDS_TO_SETTLE || holdsForGood(lens) };
}

export function markLooked(root: string, line: LensLine, result: LookBackResult, date: string): void {
  const state = stateIn(readNote(root, lensPath(line.lens)).meta, line.id);
  writeState(root, line, nextState(state, line.lens, result, date));
}

export function markHard(root: string, line: LensLine): void {
  const state = stateIn(readNote(root, lensPath(line.lens)).meta, line.id);
  writeState(root, line, { ...state, hard: true });
}

export function addMonths(iso: string, months: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

export const lookedThisYear = (state: LookBackState, now: string) => state.looked !== undefined && addMonths(state.looked, YEAR) > now;

export function isYearlyDue(line: LensLine, state: LookBackState, now: string): boolean {
  const waits = WAITS[line.lens];
  if (!waits || state.settled || lookedThisYear(state, now)) return false;
  const wait = waits[Math.min(state.held + state.skipped, waits.length - 1)];
  return addMonths(state.looked ?? line.date, wait) <= now;
}
