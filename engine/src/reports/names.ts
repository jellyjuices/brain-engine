import { COMMON, FIRST_NAMES, PLACE_WORDS, STOP } from "./name-words.ts";

export function plainText(body: string): string {
  return body
    .replace(/^(```|~~~)[\s\S]*?^\1.*$/gm, " ")
    .replace(/`[^`\n]*`/g, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/!?\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[*_]{1,3}/g, "");
}

export function lowerWords(bodies: string[]): Set<string> {
  const out = new Set<string>();
  for (const body of bodies) for (const m of plainText(body).matchAll(/\b[a-z]{3,}\b/g)) out.add(m[0]);
  return out;
}

const reEsc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const isStop = (word: string) => STOP.has(word.toLowerCase());
const POSSESSIVE = /['’]s$/;

function startsSentence(line: string, index: number): boolean {
  const before = line.slice(0, index).replace(/\s+$/, "");
  return before === "" || /^(?:[-*+]|\d+\.)(?:\s+\[[ xX]\])?$/.test(before) || /[.!?:·—–-]$/.test(before);
}

function isCommonWord(word: string, lower: Set<string>): boolean {
  return COMMON.has(word) || lower.has(word.toLowerCase()) || (word.length > 5 && /ing$/.test(word));
}

function nameFrom(line: string, match: RegExpMatchArray, lower: Set<string>): string | undefined {
  const start = startsSentence(line, match.index ?? 0);
  let words = match[0].split(" ");
  if (start && words.length === 1 && isCommonWord(words[0], lower)) return undefined;
  while (words.length && isStop(words[0])) words = words.slice(1);
  let end = words.length;
  while (end && isStop(words[end - 1])) end--;
  words = words.slice(0, end);
  if (words.length === 1) words = [words[0].replace(POSSESSIVE, "")];
  const weak = !words.length || (words.length === 1 && (isStop(words[0]) || words[0].length < 3));
  return weak ? undefined : words.join(" ");
}

const NAME = /\b(?:(?:St|Mt|Dr|Mr|Mrs|Ms)\. )?[A-Z][a-z]+(?:['’]s)?(?: [A-Z][a-z]+(?:['’]s)?){0,2}\b/g;

export function namesIn(body: string, lower: Set<string> = new Set()): string[] {
  return plainText(body)
    .split("\n")
    .flatMap((line) => (/^\s*#/.test(line) ? [] : [...line.matchAll(NAME)].flatMap((m) => nameFrom(line, m, lower) ?? [])));
}

export function withoutSplitTails(names: string[]): string[] {
  const tails = new Set(names.filter((n) => n.includes(" ")).map((n) => n.split(" ").pop()!.toLowerCase()));
  return names.filter((n) => n.includes(" ") || !tails.has(n.toLowerCase()));
}

const CUE_BEFORE = "call|met|meet|ask|asked|tell|told|email|emailed|text|texted|thank|thanks to|talk to|talked to|spoke to|spoke with";
const CUE_AFTER = "said|says|told|asked|called|replied|thinks|wants|emailed|texted|mentioned";
const TIES =
  "friend|partner|boyfriend|girlfriend|husband|wife|ex|fiancée?|brother|sister|sibling|mom|mum|mother|dad|father|son|daughter|cousin|aunt|uncle|grandma|grandpa|grandmother|grandfather|niece|nephew|roommate|neighbou?r|boss|manager|mentor|coach|therapist|doctor|dentist|teacher|co-?founder|colleague|co-?worker|landlord";

function says(text: string, pattern: string, name: string): boolean {
  return [...text.matchAll(new RegExp(pattern, "gi"))].some((m) => m[1] === name);
}

export function hasTie(name: string, text: string): boolean {
  const n = `(${reEsc(name)})\\b`;
  const tie = `my (?:[\\w-]+ ){0,2}(?:${TIES})`;
  return says(text, `\\b${tie},? ${n}`, name) || says(text, `\\b${n}(?:,| is| was) ${tie}\\b`, name);
}

function hasCue(name: string, text: string): boolean {
  const n = `(${reEsc(name)})\\b`;
  return says(text, `\\b(?:${CUE_BEFORE}) ${n}`, name) || says(text, `\\b${n} (?:${CUE_AFTER})\\b`, name);
}

export function isPerson(name: string, text: string): boolean {
  const words = name.split(" ");
  if (PLACE_WORDS.has(name.toLowerCase()) || words.some(isStop) || words.length > 2) return false;
  return FIRST_NAMES.has(words[0].toLowerCase()) || hasTie(name, text) || (words.length === 1 && hasCue(name, text));
}
