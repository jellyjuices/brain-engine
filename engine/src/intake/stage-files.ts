import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Track } from "./lenses.ts";

export const STAGE_FILES: Record<Track, string> = {
  self: ".claude/skills/intake/stages.md",
  work: ".claude/skills/intake/stages-work.md",
};

const FIRST_QUOTED = /"([^"]*)"|[“”]([^“”]*)[“”]/;
const UNESCAPED_PIPE = /(?<!\\)\|/;

export function stageLines(root: string, track: Track): string[] | undefined {
  const file = join(root, STAGE_FILES[track]);
  return existsSync(file) ? readFileSync(file, "utf8").split("\n") : undefined;
}

const cellsOf = (line: string) => line.split(UNESCAPED_PIPE).map((cell) => cell.replaceAll("\\|", "|").trim());
const startsWithColumn = (cells: string[]) => cells.findIndex((cell) => cell.toLowerCase() === "starts with");

export function startQuestion(lines: string[], label: string): string | undefined {
  const rows = lines.map(cellsOf);
  const headerAt = rows.findIndex((cells) => startsWithColumn(cells) !== -1);
  if (headerAt === -1) return undefined;
  const row = rows.slice(headerAt + 1).find((cells) => cells[1] === label);
  const quoted = row?.[startsWithColumn(rows[headerAt])]?.match(FIRST_QUOTED);
  return (quoted?.[1] ?? quoted?.[2])?.trim() || undefined;
}
