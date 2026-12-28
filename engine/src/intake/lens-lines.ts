import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { SEP } from "../../shared/line/index.ts";
import { readNote } from "../core/files.ts";
import { extractLinks } from "../../shared/links/index.ts";
import { LENSES, lensPath, needLens } from "./lenses.ts";

export const ANSWERS = ["held", "changed"] as const;
export type Answer = (typeof ANSWERS)[number];

export interface LensLine {
  id: string;
  lens: string;
  date: string;
  text: string;
  links: string[];
  quote?: string;
  revisits?: string;
  answer?: Answer;
}

const ID = /^([a-z]+)-[0-9a-f]{8}$/;
const DAY_HEADING = /^## (\d{4}-\d{2}-\d{2})\b/;
const RAW_LINK = / \(\[raw\]\([^)]*\)\)/;
const LINK = /\[([^\]]+)\]\([^)]*\)/g;
const TAIL = /^(by .+|work)$/;
const QUOTE = /^ {2}- In their words: "(.*)"$/;
const REVISITS = /^ {2}- Revisits ([a-z]+-[0-9a-f]{8})(?: · (held|changed))?$/;

export const revisitsLine = (id: string, answer: Answer) => `  - Revisits ${id}${SEP}${answer}`;

function plainLine(line: string): string {
  const parts = line.slice(2).replace(RAW_LINK, "").replace(LINK, "$1").split(SEP);
  while (parts.length > 1 && TAIL.test(parts.at(-1)!.trim())) parts.pop();
  return parts.join(SEP).trim();
}

function idFor(lens: string, date: string, text: string, seen: Map<string, number>): string {
  const key = `${date}\n${text}`;
  const n = seen.get(key) ?? 0;
  seen.set(key, n + 1);
  return `${lens}-${createHash("sha256").update(`${key}\n${n}`).digest("hex").slice(0, 8)}`;
}

function addDetail(line: string, owner: LensLine): void {
  const quote = QUOTE.exec(line);
  if (quote) owner.quote = quote[1];
  const back = REVISITS.exec(line);
  if (back) Object.assign(owner, { revisits: back[1], answer: back[2] as Answer | undefined });
}

const isAnswer = (line: string) => line.startsWith("- ") && !/^- \[[ xX]\] /.test(line);

function dayBlocks(log: string): { date: string; lines: string[] }[] {
  const blocks = log.split(/^(?=## )/m).map((block) => block.split("\n"));
  return blocks.flatMap(([head, ...lines]) => {
    const date = DAY_HEADING.exec(head)?.[1];
    return date ? [{ date, lines }] : [];
  });
}

function parseLines(lens: string, path: string, log: string): LensLine[] {
  const seen = new Map<string, number>();
  return dayBlocks(log).flatMap(({ date, lines }) => {
    const out: LensLine[] = [];
    for (const line of lines) {
      const text = plainLine(line);
      if (isAnswer(line)) out.push({ id: idFor(lens, date, text, seen), lens, date, text, links: extractLinks(path, line) });
      else if (out.length) addDetail(line, out.at(-1)!);
    }
    return out;
  });
}

export function lensLines(root: string, slug: string): LensLine[] {
  const path = lensPath(slug);
  if (!existsSync(join(root, path))) return [];
  const log = readNote(root, path).body.split(/^# Intake log[ \t]*$/m).slice(1).join("\n");
  return parseLines(slug, path, log);
}

function lensLineAt(root: string, id: string): LensLine | undefined {
  const lens = ID.exec(id)?.[1];
  if (!LENSES.some((l) => l.slug === lens)) return undefined;
  return lensLines(root, needLens(lens!).slug).find((l) => l.id === id);
}

export function needLensLine(root: string, id: string): LensLine {
  const line = lensLineAt(root, id.trim());
  if (!line) throw new Error(`No lens line has the id "${id}". Get one from: brain intake related`);
  return line;
}
