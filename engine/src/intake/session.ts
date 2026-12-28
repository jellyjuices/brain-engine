import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { writeAtomic } from "../core/files.ts";
import { today } from "../core/notes.ts";

const SESSION_FILE = ".reports/intake-session.json";

export interface SessionChange {
  kind: "new" | "relation" | "fact" | "todo";
  subject: string;
  type?: string;
  text: string;
  path: string;
}

export interface SessionState {
  date: string;
  asked: string[];
  offered: string[];
  openAsked: string[];
  changes: SessionChange[];
  saved: number;
  lookBacks: string[];
  lookedBackLast: boolean;
}

export interface LookBackTurn {
  ok: boolean;
  why?: string;
}

const fresh = (date: string): SessionState => ({ date, asked: [], offered: [], openAsked: [], changes: [], saved: 0, lookBacks: [], lookedBackLast: false });

const wasUsed = (s: SessionState) => s.saved + s.asked.length + s.offered.length + s.openAsked.length + s.changes.length + s.lookBacks.length > 0;

export function nextSession(last: SessionState, date = today()): SessionState {
  return { ...fresh(date), lookedBackLast: wasUsed(last) ? last.lookBacks.length > 0 : last.lookedBackLast };
}

export function readSession(root: string, date = today()): SessionState {
  const full = join(root, SESSION_FILE);
  if (!existsSync(full)) return fresh(date);
  try {
    const session = { ...fresh(date), ...(JSON.parse(readFileSync(full, "utf8")) as Partial<SessionState>) };
    return session.date === date ? session : nextSession(session, date);
  } catch {
    return fresh(date);
  }
}

export function writeSession(root: string, s: SessionState): void {
  mkdirSync(dirname(join(root, SESSION_FILE)), { recursive: true });
  writeAtomic(join(root, SESSION_FILE), JSON.stringify(s, null, 2) + "\n");
}

export function record(root: string, c: SessionChange): void {
  const session = readSession(root);
  writeSession(root, { ...session, changes: [...session.changes, c] });
}

export function recordSave(root: string): void {
  const session = readSession(root);
  writeSession(root, { ...session, saved: session.saved + 1 });
}

export function recordLookBack(root: string, id: string): void {
  const session = readSession(root);
  writeSession(root, { ...session, lookBacks: [...new Set([...session.lookBacks, id])] });
}

export function lookBackTurn(root: string, date = today()): LookBackTurn {
  const session = readSession(root, date);
  if (session.lookBacks.length) return { ok: false, why: "One look back happened this session." };
  if (session.lookedBackLast) return { ok: false, why: "The last session had a look back." };
  return { ok: true };
}
