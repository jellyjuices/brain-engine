import { readQuestion } from "../../shared/ask/question.ts";
import type { DigestLine } from "../../shared/ask/digest.ts";
import { questionWords, wordsIn } from "./ask-words.ts";

const MAX_BYTES = 3400;
const MAX_ASIDE = 8;
const MAX_OTHER = 8;

const RULES = "Answer only from the lines below. Give the place of each line you use. When no line answers the question, say the brain does not hold the answer. Never guess, and never fill a gap from a line about something else.";
const NO_LINES = "The brain holds no line on this question. Say so. Never guess an answer. To look another way, call find with one or two exact words.";
const HOLDING = "Lines that hold words of the question (place | note | date | line):";
const ASIDE = "Lines that hold words of the question, from notes it does not name. They can be about someone or something else:";
const OTHER = "Other lines that may relate. They hold no word of the question and may not be about it:";

export interface AskCover {
  named: string[];
  missing: string[];
  holding: DigestLine[];
  aside: DigestLine[];
  other: DigestLine[];
}

const quoted = (words: readonly string[]) => words.map((word) => `"${word}"`).join(", ");
const has = (text: string, words: readonly string[]) => wordsIn(text, words).length;
const lineWords = (line: DigestLine) => `${line.heading ?? ""} ${line.text}`;

export function askCover(question: string, lines: readonly DigestLine[]): AskCover {
  const words = questionWords(readQuestion(question).terms);
  const named = words.filter((word) => lines.some((line) => has(line.title, [word])));
  const topic = words.filter((word) => !named.includes(word));
  const missing = topic.filter((word) => !lines.some((line) => has(lineWords(line), [word])));
  if (!topic.length) return { named, missing, holding: [...lines], aside: [], other: [] };
  const onTopic = lines.filter((line) => has(lineWords(line), topic)).sort((a, b) => has(lineWords(b), topic) - has(lineWords(a), topic));
  const aboutNamed = (line: DigestLine) => !named.length || has(`${line.title} ${line.text}`, named) > 0;
  return {
    named,
    missing,
    holding: onTopic.filter(aboutNamed),
    aside: onTopic.filter((line) => !aboutNamed(line)),
    other: lines.filter((line) => !onTopic.includes(line)),
  };
}

function shown(line: DigestLine): string {
  const parts = [`${line.path}:${line.line}`, `${line.title}${line.type ? ` (${line.type})` : ""}`];
  if (line.date) parts.push(line.date);
  return `${parts.join(" | ")} | ${line.heading ? `[${line.heading}] ` : ""}${line.text}`;
}

function header(question: string, cover: AskCover): string[] {
  const out = [`Question: ${question}`];
  if (cover.missing.length) out.push(`No line holds these words of the question: ${quoted(cover.missing)}. A line can still answer in other words. Check before you use one.`);
  if (!cover.holding.length) out.push("No line about what the question names holds another word of the question. The brain likely does not hold the answer.");
  out.push(RULES);
  return out;
}

function section(title: string, lines: readonly DigestLine[], room: { left: number }): string[] {
  const out: string[] = [];
  for (const line of lines) {
    const text = shown(line);
    const size = Buffer.byteLength(text) + 1;
    if (size > room.left) break;
    room.left -= size;
    out.push(text);
  }
  if (!out.length) return [];
  const cut = lines.length - out.length;
  return ["", title, ...out, ...(cut ? [`(${cut} more lines not shown. Ask with more exact words, or call read_note with a path.)`] : [])];
}

export function askText(question: string, lines: readonly DigestLine[]): string {
  if (!lines.length) return `Question: ${question}\n${NO_LINES}\n`;
  const cover = askCover(question, lines);
  const head = header(question, cover);
  const room = { left: MAX_BYTES - Buffer.byteLength(head.join("\n")) };
  const body = [section(HOLDING, cover.holding, room), section(ASIDE, cover.aside.slice(0, MAX_ASIDE), room), section(OTHER, cover.other.slice(0, MAX_OTHER), room)];
  return `${[...head, ...body.flat()].join("\n")}\n`;
}
