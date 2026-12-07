import test from "node:test";
import assert from "node:assert/strict";
import { readQuestion } from "../shared/ask/question.ts";

test("readQuestion identifies a question starting with when", () => {
  const result = readQuestion("when did I last see Sam?");
  assert.equal(result.isQuestion, true);
  assert.equal(result.kind, "when");
  assert.equal(result.terms, "last see Sam");
});

test("readQuestion returns not a question for plain text", () => {
  const result = readQuestion("Sam");
  assert.equal(result.isQuestion, false);
  assert.equal(result.kind, "other");
  assert.equal(result.terms, "Sam");
});

test("readQuestion identifies a what question", () => {
  const result = readQuestion("what is the plan");
  assert.equal(result.kind, "what");
});

test("readQuestion returns terms as question mark for lone punctuation", () => {
  const result = readQuestion("?");
  assert.equal(result.terms, "?");
});
