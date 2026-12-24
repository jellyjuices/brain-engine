export { inline, type InlineToken } from "./inline-tokens.ts";

export interface ListItem {
  text: string;
  level: number;
  ordered: boolean;
  checked?: boolean;
  section: string;
}

export type Block =
  | { t: "heading"; level: number; text: string }
  | { t: "para"; text: string }
  | { t: "list"; items: ListItem[] }
  | { t: "code"; text: string }
  | { t: "quote"; text: string }
  | { t: "hr" }
  | { t: "table"; head: string[]; rows: string[][] };

const ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const DIVIDER_CELL = /^:?-+:?$/;

const QUOTE = /^>\s?/;
const FENCE = "```";

type Read = { block?: Block; next: number };
type Reader = (lines: string[], i: number, section: string) => Read | null;

function takeWhile(lines: string[], from: number, keep: (line: string) => boolean): number {
  let end = from;
  while (end < lines.length && keep(lines[end]!)) end++;
  return end;
}

function readCode(lines: string[], i: number): Read | null {
  if (!lines[i]!.trim().startsWith(FENCE)) return null;
  const end = takeWhile(lines, i + 1, (l) => !l.trim().startsWith(FENCE));
  return { block: { t: "code", text: lines.slice(i + 1, end).join("\n") }, next: end + 1 };
}

function readBlank(lines: string[], i: number): Read | null {
  return lines[i]!.trim() ? null : { next: i + 1 };
}

function readHeading(lines: string[], i: number): Read | null {
  const heading = lines[i]!.match(/^(#{1,4})\s+(.*?)\s*#*\s*$/);
  if (!heading) return null;
  return { block: { t: "heading", level: heading[1]!.length, text: heading[2]! }, next: i + 1 };
}

function readRule(lines: string[], i: number): Read | null {
  return /^\s*([-*_])(\s*\1){2,}\s*$/.test(lines[i]!) ? { block: { t: "hr" }, next: i + 1 } : null;
}

function readQuote(lines: string[], i: number): Read | null {
  if (!QUOTE.test(lines[i]!)) return null;
  const end = takeWhile(lines, i, (l) => QUOTE.test(l));
  const text = lines
    .slice(i, end)
    .map((l) => l.replace(QUOTE, ""))
    .join(" ");
  return { block: { t: "quote", text }, next: end };
}

function listItem(m: RegExpMatchArray, section: string): ListItem {
  const box = m[3]!.match(/^\[( |x|X)\]\s+(.*)$/);
  return {
    text: box ? box[2]! : m[3]!,
    level: Math.floor(m[1]!.replace(/\t/g, "  ").length / 2),
    ordered: /\d/.test(m[2]!),
    ...(box && { checked: box[1] !== " " }),
    section,
  };
}

const CONTINUATION = /^\s{2,}\S/;
const RULE = /^([-*_])(\s*\1){2,}$/;

function startsBlock(line: string): boolean {
  const word = line.trim();
  return word.startsWith(FENCE) || word.startsWith(">") || word.startsWith("#") || RULE.test(word);
}

function continuesItem(line: string): boolean {
  return CONTINUATION.test(line) && !ITEM.test(line) && !startsBlock(line);
}

function nextFilled(lines: string[], from: number): number {
  let at = from;
  while (at < lines.length && !lines[at]!.trim()) at++;
  return at;
}

function continuationEnd(lines: string[], from: number): number {
  const at = nextFilled(lines, from);
  const line = lines[at];
  return line !== undefined && continuesItem(line) ? at : -1;
}

function readList(lines: string[], i: number, section: string): Read | null {
  if (!ITEM.test(lines[i]!)) return null;
  const items: ListItem[] = [];
  let at = i;
  while (at < lines.length) {
    const line = lines[at]!;
    const m = line.match(ITEM);
    if (m) {
      items.push(listItem(m, section));
      at++;
      continue;
    }
    const more = continuationEnd(lines, at);
    if (more < 0) break;
    const last = items[items.length - 1]!;
    last.text = `${last.text} ${lines[more]!.trim()}`;
    at = more + 1;
  }
  return { block: { t: "list", items }, next: at };
}

function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/(?<!\\)\|$/, "")
    .split(/(?<!\\)\|/)
    .map((cell) => cell.replace(/\\\|/g, "|").trim());
}

function isRowLine(line: string | undefined): line is string {
  return line !== undefined && line.includes("|") && !startsBlock(line);
}

function startsTable(head: string, divider: string | undefined): boolean {
  if (!isRowLine(head) || ITEM.test(head) || !isRowLine(divider)) return false;
  const marks = cells(divider);
  return marks.length === cells(head).length && marks.every((m) => DIVIDER_CELL.test(m));
}

function readTable(lines: string[], i: number): Read | null {
  if (!startsTable(lines[i]!, lines[i + 1])) return null;
  const head = cells(lines[i]!);
  const end = takeWhile(lines, i + 2, isRowLine);
  const rows = lines.slice(i + 2, end).map((line) => {
    const row = cells(line);
    return head.map((_, column) => row[column] ?? "");
  });
  return { block: { t: "table", head, rows }, next: end };
}

const READERS: Reader[] = [
  readCode,
  readBlank,
  readHeading,
  readTable,
  readRule,
  readQuote,
  readList,
];

function readBlock(lines: string[], i: number, section: string): Read | null {
  for (const reader of READERS) {
    const read = reader(lines, i, section);
    if (read) return read;
  }
  return null;
}

export function parseBlocks(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let section = "";
  let para: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const read = readBlock(lines, i, section);
    if (!read) {
      para.push(lines[i]!.trim());
      i++;
      continue;
    }
    if (para.length) blocks.push({ t: "para", text: para.join(" ") });
    para = [];
    if (read.block?.t === "heading") section = read.block.text;
    if (read.block) blocks.push(read.block);
    i = read.next;
  }
  if (para.length) blocks.push({ t: "para", text: para.join(" ") });
  return blocks;
}
