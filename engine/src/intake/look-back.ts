import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { writeAtomic } from "../core/files.ts";

export function lineId(line: string): string {
  const hash = createHash("sha1").update(line.trim()).digest("hex");
  return hash.slice(0, 8);
}

export interface LensLine {
  id: string;
  text: string;
  date: string;
  line: number;
}

export function lensLines(root: string, slug: string): LensLine[] {
  const rel = `me/${slug}.md`;
  const full = join(root, rel);
  if (!existsSync(full)) return [];
  const content = readFileSync(full, "utf8").split("\n");
  const lines: LensLine[] = [];
  let inIntakeLog = false;
  let currentDate = "";
  for (let i = 0; i < content.length; i++) {
    const line = content[i];
    if (line === "# Intake log") {
      inIntakeLog = true;
      continue;
    }
    if (inIntakeLog && /^## \d{4}-\d{2}-\d{2}/.test(line)) {
      currentDate = line.slice(3, 13);
      continue;
    }
    if (inIntakeLog && /^## /.test(line) && !/^## \d{4}-\d{2}-\d{2}/.test(line)) {
      break;
    }
    if (inIntakeLog && /^- /.test(line) && !/^  - /.test(line)) {
      const text = line.slice(2);
      lines.push({
        id: lineId(line),
        text,
        date: currentDate,
        line: i + 1,
      });
    }
  }
  return lines;
}

export interface LineState {
  looked?: string;
  held: number;
  settled: boolean;
}

export interface LookBack {
  lines: Record<string, LineState>;
  sessions: string[];
}

export function readLookBack(root: string): LookBack {
  const full = join(root, ".brain", "look-back.json");
  if (!existsSync(full)) return { lines: {}, sessions: [] };
  const data = JSON.parse(readFileSync(full, "utf8"));
  return { lines: data.lines ?? {}, sessions: data.sessions ?? [] };
}

export function recordLook(root: string, id: string, held: boolean): LineState {
  const today = process.env.BRAIN_TODAY ?? new Date().toISOString().slice(0, 10);
  const full = join(root, ".brain", "look-back.json");
  if (!existsSync(full)) {
    mkdirSync(join(root, ".brain"), { recursive: true });
  }
  const lb = readLookBack(root);
  const state: LineState = held
    ? { looked: today, held: (lb.lines[id]?.held ?? 0) + 1, settled: false }
    : { looked: today, held: 0, settled: false };
  if (state.held >= 2) {
    state.settled = true;
  }
  lb.lines[id] = state;
  if (!lb.sessions.includes(today)) {
    lb.sessions.push(today);
  }
  writeAtomic(full, JSON.stringify(lb, null, 2));
  return state;
}
