import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { saveLensAnswer } from "../src/intake/lens-answers.ts";
import { BIN, makeBrain } from "./fixture.ts";

afterEach(() => delete process.env.BRAIN_TODAY);

function fixture(): string {
  const root = makeBrain();
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(join(root, "me", "settings.yaml"), 'called: ""\npronouns: ""\nown_words: []\nstop_word: pause\nstages_done: {}\n');
  return root;
}

test("saveLensAnswer with frame work adds · work to the lens line", () => {
  const root = fixture();
  const n = saveLensAnswer(root, "values", "Clients come to me for calm.", { frame: "work" });
  assert.equal(n.path, "me/values.md");
  assert.match(n.body, /- Clients come to me for calm\. · work/);
});

test("saveLensAnswer with no frame does not add · work", () => {
  const root = fixture();
  const n = saveLensAnswer(root, "values", "Clients come to me for calm.");
  assert.equal(n.path, "me/values.md");
  assert.doesNotMatch(n.body, /· work/);
});

test("saveLensAnswer refuses any frame value other than work", () => {
  const root = fixture();
  assert.throws(() => saveLensAnswer(root, "values", "Clients come to me for calm.", { frame: "home" as "work" }), /frame must be work/);
});
