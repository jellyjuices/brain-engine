import { test } from "node:test";
import assert from "node:assert/strict";
import { titleFrom } from "../shared/title/index.ts";

test("ten words gives first six", () => {
  const text = "one two three four five six seven eight nine ten";
  assert.equal(titleFrom(text), "one two three four five six");
});

test("end punctuation is cut", () => {
  assert.equal(titleFrom("Hello world!"), "Hello world");
});

test("empty text gives Journal", () => {
  assert.equal(titleFrom(""), "Journal");
});
