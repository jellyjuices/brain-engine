import { readFileSync } from "node:fs";
import { join } from "node:path";
import { plainLine } from "../../shared/search/index.ts";
import { titleOf, type Note, str } from "../core/notes.ts";

export interface NoteLine {
  line: number;
  raw: string;
  text: string;
  heading: string;
  date: string | null;
  field?: string;
}

const FIELDS: Record<string, string> = {
  birthday: "Birthday",
  full_name: "Full name",
  nickname: "Nickname",
  aliases: "Also called",
  pronouns: "Pronouns",
  description: "About",
  date: "Date",
  due: "Due",
  status: "Status",
};
const PAIR = /^([a-z_]+):\s*(\S.*)$/;
const HEADING = /^#{1,6}\s+(.*)$/;
const FENCE = /^\s*(```|~~~)/;
const DATED = /^\s*[-*]\s+(\d{4}-\d{2}-\d{2})\s+·\s+(.*)$/;
const DAY = /^(\d{4}|-)-(\d{2})-(\d{2})$/;
const MAX_CHARS = 500;

function dayWords(value: string): string {
  const [, year, month, day] = DAY.exec(value) ?? [];
  if (!month || !day) return value;
  const words = new Date(2000, Number(month) - 1, Number(day)).toLocaleDateString("en-CA", { month: "long", day: "numeric" });
  return year === "-" ? words : `${words}, ${year}`;
}

function fieldLine(raw: string, line: number): NoteLine[] {
  const [, key = "", value = ""] = PAIR.exec(raw) ?? [];
  const label = FIELDS[key];
  if (!label) return [];
  const text = `${label}: ${dayWords(value.replace(/^(["'[])(.*)["'\]]$/, "$2"))}`;
  return [{ line, raw: text, text, heading: "", date: null, field: key }];
}

function bodyLine(raw: string, line: number, heading: string, noteDate: string | null): NoteLine[] {
  const [, day, rest] = DATED.exec(raw) ?? [];
  const text = plainLine(rest ?? raw);
  return text ? [{ line, raw: raw.trim().slice(0, MAX_CHARS), text: text.slice(0, MAX_CHARS), heading, date: day ?? noteDate }] : [];
}

function bodyStart(lines: readonly string[]): number {
  if (lines[0]?.trim() !== "---") return 0;
  return lines.findIndex((line, i) => i > 0 && line.trim() === "---") + 1;
}

export function noteLines(root: string, path: string, noteDate: string | null = null): NoteLine[] {
  const lines = readFileSync(join(root, path), "utf8").split(/\r?\n/);
  const start = bodyStart(lines);
  let heading = "";
  let fenced = false;
  return lines.flatMap((raw, i) => {
    if (i < start) return fieldLine(raw, i + 1);
    if (FENCE.test(raw)) {
      fenced = !fenced;
      return [];
    }
    const title = fenced ? undefined : HEADING.exec(raw)?.[1];
    if (title === undefined) return bodyLine(raw, i + 1, heading, noteDate);
    heading = plainLine(title);
    return [];
  });
}

export const noteDate = (n: Note): string | null => /^\d{4}-\d{2}-\d{2}$/.exec(str(n.meta.date) ?? "")?.[0] ?? null;
