import assert from "node:assert/strict";
import { test } from "node:test";
import { buildDigest, type DigestLine } from "../shared/ask/digest.ts";
import { readQuestion } from "../shared/ask/question.ts";

const makeLine = (path: string, line: number, date: string | null = null): DigestLine => ({ path, line, date, origin: "Topic", title: "Kiln", text: `Line ${line}` });
const places = (lines: DigestLine[]) => lines.map((l) => `${l.path}:${l.line}`);

test("buildDigest keeps the order of the groups, so facts come before search hits", () => {
  const facts = [makeLine("people/robin.md", 5)];
  const found = [makeLine("journal/2026-10-30.md", 8, "2026-10-30")];
  assert.deepEqual(places(buildDigest([facts, found], 8)), ["people/robin.md:5", "journal/2026-10-30.md:8"]);
});

test("buildDigest lists a line one time when two groups hold it", () => {
  const same = makeLine("people/robin.md", 5);
  assert.deepEqual(places(buildDigest([[same], [same, makeLine("people/robin.md", 6)]], 8)), ["people/robin.md:5", "people/robin.md:6"]);
});

test("buildDigest stops at the limit", () => {
  const many = Array.from({ length: 10 }, (_, i) => makeLine("topics/kiln.md", i + 1));
  assert.equal(buildDigest([many], 8).length, 8);
});

const QUESTIONS = [
  { q: "when did I last see Sam?", isQuestion: true, kind: "when", terms: "last see Sam" },
  { q: "who is Sam?", isQuestion: true, kind: "who", terms: "Sam" },
  { q: "what is the plan", isQuestion: true, kind: "what", terms: "plan" },
  { q: "should I call Sam", isQuestion: true, kind: "other", terms: "call Sam" },
  { q: "Sam", isQuestion: false, kind: "other", terms: "Sam" },
  { q: "?", isQuestion: true, kind: "other", terms: "?" },
];

test("readQuestion gives the kind and the search terms", () => {
  assert.deepEqual(QUESTIONS.map(({ q }) => ({ q, ...readQuestion(q) })), QUESTIONS);
});
