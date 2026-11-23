import { learnedHome, type Learned } from "./learned.ts";
import { subjectsNamed } from "./names.ts";
import { nearSubjects, sureOf } from "./near.ts";
import type { SortGuess, SortHits, SortSubject } from "./types.ts";

const NONE: SortGuess = { into: null, how: "none", sure: false, people: [], re: [] };

const isPerson = (subject: SortSubject) => subject.type === "Person";

function fromNames(named: SortSubject[]): SortGuess {
  const home = named.find((subject) => !isPerson(subject)) ?? named[0]!;
  const others = named.filter((subject) => subject !== home);
  return {
    into: home.path,
    how: "named",
    sure: !isPerson(home),
    people: others.filter(isPerson).map((subject) => subject.path),
    re: others.filter((subject) => !isPerson(subject)).map((subject) => subject.path),
  };
}

export function guessHome(text: string, subjects: readonly SortSubject[], hits: SortHits, learned: Learned = new Map()): SortGuess {
  if (!text.trim()) return NONE;
  const taught = learnedHome(text, learned);
  if (taught && subjects.some((subject) => subject.path === taught)) return { into: taught, how: "learned", sure: true, people: [], re: [] };
  const named = subjectsNamed(subjects, text);
  if (named.length) return fromNames(named);
  const [top, next] = nearSubjects(hits, new Set(subjects.map((subject) => subject.path)));
  if (!top) return NONE;
  return { into: top.path, how: "near", sure: sureOf(top, next), people: [], re: [] };
}
