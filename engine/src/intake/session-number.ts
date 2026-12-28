import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { today } from "../core/notes.ts";
import { hasNote, readNote } from "../core/files.ts";
import { LENSES, lensPath } from "./lenses.ts";
import { intakeBlocks } from "./lens-answers.ts";

interface Session {
  date: string;
  n: number;
}

const RAW_FILE = /^(\d{4}-\d{2}-\d{2})-session-(\d+)\.md$/;
const BLOCK = /^(\d{4}-\d{2}-\d{2}) session (\d+)$/;

const toSession = (m: RegExpMatchArray | null): Session[] => (m ? [{ date: m[1], n: Number(m[2]) }] : []);

function rawSessions(root: string): Session[] {
  const dir = join(root, "sources", "intake");
  return existsSync(dir) ? readdirSync(dir).flatMap((f) => toSession(f.match(RAW_FILE))) : [];
}

function lensSessions(root: string): Session[] {
  return LENSES.map((l) => lensPath(l.slug))
    .filter((rel) => hasNote(root, rel))
    .flatMap((rel) => intakeBlocks(readNote(root, rel)).flatMap((b) => toSession(b.match(BLOCK))));
}

export function sessionNumber(root: string): number {
  const all = [...rawSessions(root), ...lensSessions(root)];
  const mine = all.filter((s) => s.date === today()).map((s) => s.n);
  return mine.length ? Math.max(...mine) : Math.max(0, ...all.map((s) => s.n)) + 1;
}

export function pickSession(root: string, given?: number): number {
  const n = sessionNumber(root);
  if (given !== undefined && given !== n) throw new Error(`This is session ${n}. Leave out --session: the save picks the number. Nothing was saved.`);
  return n;
}
