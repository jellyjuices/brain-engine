import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SEP } from "../../shared/line/index.ts";
import { sectionRange } from "../../shared/line/sections.ts";
import { resolveLink } from "../../shared/links/index.ts";
import { loadAll } from "../core/files.ts";
import { type Note, slugOf, titleOf } from "../core/notes.ts";
import { lensPath } from "./lenses.ts";
import { lensLines } from "./look-back.ts";
import { isIntakeCapture } from "./scoped.ts";

interface AnswerLine {
  id: string;
  date: string;
  text: string;
  quote?: string;
  raw?: string;
}

interface Answer {
  newest: AnswerLine;
  older: AnswerLine[];
}

interface AnswersReply {
  notes: { path: string; title: string; answers: Answer[] }[];
  inbox: number;
}

interface Entry {
  line: number;
  revisits?: string;
  shown: AnswerLine;
}

const RAW_LINK = / \(\[raw\]\(([^)\s]+)\)\)/;
const MARK = /^(revisits [0-9a-f]{8}|changed|held|work|hard|by .+)$/;
const REVISITS = /^revisits ([0-9a-f]{8})$/;
const QUOTE = /^\s+- In their words: "(.*)"\s*$/;

function unmarked(line: string) {
  const parts = line.replace(RAW_LINK, "").split(SEP);
  let revisits: string | undefined;
  while (parts.length > 1 && MARK.test(parts.at(-1)!.trim())) revisits = REVISITS.exec(parts.pop()!.trim())?.[1] ?? revisits;
  return { text: parts.join(SEP).trim(), revisits };
}

function entries(root: string, note: Note): Entry[] {
  const content = readFileSync(join(root, note.path), "utf8").split("\n");
  const end = sectionRange(content, "# Intake log")?.[1] ?? 0;
  return lensLines(root, slugOf(note))
    .filter((l) => l.line <= end)
    .map((l) => {
      const { text, revisits } = unmarked(l.text);
      const quote = QUOTE.exec(content[l.line] ?? "")?.[1];
      const link = RAW_LINK.exec(l.text)?.[1];
      const raw = link ? (resolveLink(note.path, link) ?? undefined) : undefined;
      return { line: l.line, revisits, shown: { id: l.id, date: l.date, text, ...(quote && { quote }), ...(raw && { raw }) } };
    });
}

const oldestFirst = (a: Entry, b: Entry) => a.shown.date.localeCompare(b.shown.date) || a.line - b.line;

function tied(lines: Entry[]): Answer[] {
  const chains: Entry[][] = [];
  const chainOf = new Map<string, Entry[]>();
  for (const entry of [...lines].sort(oldestFirst)) {
    let chain = entry.revisits ? chainOf.get(entry.revisits) : undefined;
    if (!chain) chains.push((chain = []));
    chain.push(entry);
    chainOf.set(entry.shown.id, chain);
  }
  return chains
    .sort((a, b) => oldestFirst(b.at(-1)!, a.at(-1)!))
    .map((chain) => {
      const [newest, ...older] = chain.map((e) => e.shown).reverse();
      return { newest, older };
    });
}

export function intakeAnswers(root: string): AnswersReply {
  const all = loadAll(root);
  const notes = all
    .filter((n) => n.path === lensPath(slugOf(n)))
    .sort((a, b) => a.path.localeCompare(b.path))
    .map((n) => ({ path: n.path, title: titleOf(n), answers: tied(entries(root, n)) }));
  const inbox = all.filter((n) => isIntakeCapture(n) && n.meta.outcome !== "drop").length;
  return { notes: notes.filter((n) => n.answers.length), inbox };
}
