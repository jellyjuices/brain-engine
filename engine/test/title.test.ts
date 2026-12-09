import { test } from "node:test";
import assert from "node:assert/strict";
import { titleFrom } from "../shared/title/index.ts";

const TITLES = [
  { name: "ten words gives first six", text: "one two three four five six seven eight nine ten", title: "one two three four five six" },
  { name: "end punctuation is cut", text: "Hello world!", title: "Hello world" },
  { name: "empty text gives Journal", text: "", title: "Journal" },
];

for (const c of TITLES) {
  test(c.name, () => {
    assert.equal(titleFrom(c.text), c.title);
  });
}
