import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { SEP } from "../../shared/line/index.ts";
import { linkWords } from "../../shared/links/index.ts";
import { readNote } from "../core/files.ts";
import { LENSES, lensPath, lensPrivacy } from "../intake/lenses.ts";

export interface Answer {
  id: string;
  lens: string;
  line: string;
  question?: string;
  raw?: string;
}

interface LensLine {
  day: string;
  text: string;
  file?: string;
}

interface RawBlock {
  slug: string;
  question?: string;
  answer: string;
}

const RAW_LINK = / \(\[raw\]\(\.\.\/(sources\/intake\/[\w.-]+\.md)\)\)/;
const REDACTED = "[redacted";
const shortHash = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 12);
const live = (text: string | undefined) => (text && !text.startsWith(REDACTED) ? text : undefined);
const FIRST_WORDS = 30;
const wordsOf = (text: string) => text.toLowerCase().match(/\p{L}{4,}/gu) ?? [];

function sameAnswer(line: string, raw: string): boolean {
  const said = wordsOf(line);
  const opening = new Set(wordsOf(raw).slice(0, FIRST_WORDS));
  return !said.length || said.some((w) => opening.has(w));
}

function parseLine(day: string, line: string): LensLine {
  const parts = line.slice(2).split(SEP);
  const by = parts.findLastIndex((p, i) => i > 0 && p.startsWith("by "));
  const head = (by > 0 ? parts.slice(0, by) : parts).join(SEP);
  const file = RAW_LINK.exec(head)?.[1];
  return { day, text: linkWords(head.replace(RAW_LINK, "")).trim(), ...(file && { file }) };
}

function lensLines(root: string, slug: string): LensLine[] {
  const rel = lensPath(slug);
  if (!existsSync(join(root, rel))) return [];
  const log = readNote(root, rel).body.split(/^# Intake log[ \t]*$/m)[1] ?? "";
  const out: LensLine[] = [];
  let day = "";
  for (const line of log.split("\n")) {
    if (line.startsWith("# ")) break;
    if (line.startsWith("## ")) day = line.slice(3).trim();
    else if (line.startsWith("- ")) out.push(parseLine(day, line));
  }
  return out;
}

function rawBlocks(root: string, file: string): RawBlock[] {
  const full = join(root, file);
  if (!existsSync(full)) return [];
  return readFileSync(full, "utf8")
    .split(/^## /m)
    .slice(1)
    .map((block) => {
      const [head, ...rest] = block.split("\n");
      const body = rest.join("\n");
      return { slug: head.split("·")[1]?.trim() ?? "", question: /^\*\*Q:\*\* (.+)$/m.exec(body)?.[1].trim(), answer: body.split(/^\*\*A:\*\* /m)[1]?.trim() ?? "" };
    });
}

function matched(blocks: RawBlock[], count: number): RawBlock[] | undefined {
  if (blocks.length === count) return blocks;
  const kept = blocks.filter((b) => live(b.answer));
  return kept.length === count ? kept : undefined;
}

function pairRaw(root: string, slug: string, lines: readonly LensLine[]): (RawBlock | undefined)[] {
  const files = [...new Set(lines.flatMap((l) => (l.file ? [l.file] : [])))];
  const byFile = new Map(files.map((f) => [f, matched(rawBlocks(root, f).filter((b) => b.slug === slug), lines.filter((l) => l.file === f).length)]));
  const seen = new Map<string, number>();
  return lines.map((l) => {
    if (!l.file) return undefined;
    const n = seen.get(l.file) ?? 0;
    seen.set(l.file, n + 1);
    return byFile.get(l.file)?.[n];
  });
}

export function answersOf(root: string, slug: string): Answer[] {
  const privacy = lensPrivacy(root, slug);
  if (privacy === "skip") return [];
  const lines = lensLines(root, slug);
  const raws = privacy === "full" ? pairRaw(root, slug, lines) : [];
  const seen = new Map<string, number>();
  return lines.map((l, i) => {
    const key = `${slug}\n${l.day}\n${l.text}`;
    const n = seen.get(key) ?? 0;
    seen.set(key, n + 1);
    const answer = live(raws[i]?.answer);
    const raw = answer && sameAnswer(l.text, answer) ? answer : undefined;
    const question = raw && live(raws[i]?.question);
    return { id: shortHash(`${key}\n${n}`), lens: slug, line: l.text, ...(question && { question }), ...(raw && { raw }) };
  });
}

export const savedAnswers = (root: string): Answer[] => LENSES.flatMap((l) => answersOf(root, l.slug));
