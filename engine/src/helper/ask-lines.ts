import { buildDigest, type DigestLine } from "../../shared/ask/digest.ts";
import { subjectsNamed, type SortSubject } from "../../shared/sort/index.ts";
import { type Note, str, titleOf, typeOf } from "../core/notes.ts";
import type { FindHit } from "../core/search.ts";
import { bestByWords, questionWords, wordsIn } from "./ask-words.ts";
import { noteDate, noteLines, type NoteLine } from "./note-lines.ts";
import { isPrivate, openSubjects } from "./subjects.ts";

interface Placed {
  n: Note;
  line: NoteLine;
}

export const MAX_LINES = 60;
const MAX_NAMED = 3;
const LINES_PER_NAMED = 24;
const MAX_WORD_LINES = 16;
const MAX_HITS = 10;
const LINES_PER_HIT = 3;
const BIRTHDAY = /\b(birthdays?|bdays?|born)\b/i;
const POSSESSIVE = /(\p{L}{2,})['’]?s(?=$|[^\p{L}])/gu;

export const canAsk = (path: string) => !isPrivate(path) && !path.startsWith(".archive/");

function askNames(s: SortSubject, byPath: Map<string, Note>): SortSubject {
  const meta = byPath.get(s.path)?.meta ?? {};
  const more = [str(meta.full_name), str(meta.nickname)].filter((name): name is string => !!name);
  return { ...s, aliases: [...s.aliases, ...more] };
}

function namedNotes(notes: readonly Note[], question: string): Note[] {
  const byPath = new Map(notes.map((n) => [n.path, n]));
  const subjects = openSubjects(notes).map((s) => askNames(s, byPath));
  const exact = subjectsNamed(subjects, question);
  const owned = subjectsNamed(subjects, question.replace(POSSESSIVE, "$1"));
  const paths = new Set([...exact, ...owned].map((s) => s.path));
  return [...paths].slice(0, MAX_NAMED).flatMap((path) => byPath.get(path) ?? []);
}

function bestLines(lines: readonly NoteLine[], words: readonly string[], limit: number): NoteLine[] {
  return lines
    .map((line) => ({ line, score: wordsIn(`${line.heading} ${line.text}`, words).length, field: line.field ? 1 : 0 }))
    .sort((a, b) => b.field - a.field || b.score - a.score || a.line.line - b.line.line)
    .slice(0, limit)
    .map((item) => item.line);
}

function toDigestLine({ n, line }: Placed): DigestLine {
  const type = typeOf(n);
  return { path: n.path, line: line.line, date: line.date, origin: type ?? "Note", title: titleOf(n), ...(type && { type }), ...(line.heading && { heading: line.heading }), text: line.text };
}

function nearHit(lines: readonly NoteLine[], hit: FindHit): NoteLine[] {
  const own = lines.filter((line) => line.line === hit.line && !line.field);
  if (own.length) return own;
  if (hit.kind === "card") return lines.filter((line) => line.field === "description");
  const first = lines.find((line) => line.line > hit.line);
  return first ? lines.filter((line) => line.line > hit.line && line.heading === first.heading) : [];
}

export function askLines(root: string, notes: readonly Note[], question: string, hits: readonly FindHit[]): DigestLine[] {
  const open = new Map(notes.filter((n) => canAsk(n.path)).map((n) => [n.path, { n, lines: noteLines(root, n.path, noteDate(n)) }]));
  const all = [...open.values()].flatMap(({ n, lines }) => lines.map((line) => ({ n, line })));
  const words = questionWords(question);
  const pick = (path: string, choose: (lines: NoteLine[]) => NoteLine[], limit: number): Placed[] => {
    const note = open.get(path);
    return note ? bestLines(choose(note.lines), words, limit).map((line) => ({ n: note.n, line })) : [];
  };

  const named = namedNotes(notes, question);
  const facts = named.flatMap((n) => pick(n.path, (lines) => lines, LINES_PER_NAMED));
  const asksAll = BIRTHDAY.test(question) && !named.some((n) => typeOf(n) === "Person");
  const birthdays = asksAll ? all.filter(({ line }) => line.field === "birthday") : [];
  const rows = all.map((item) => ({ item, text: `${titleOf(item.n)} ${item.line.heading} ${item.line.text}`, date: item.line.date }));
  const worded = bestByWords(rows, words, MAX_WORD_LINES);
  const found = hits.slice(0, MAX_HITS).flatMap((hit) => pick(hit.path, (lines) => nearHit(lines, hit), LINES_PER_HIT));
  return buildDigest([facts, birthdays, worded, found].map((group) => group.map(toDigestLine)), MAX_LINES);
}
