import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { findStage, markStageDone, readSettings } from "../src/intake/lenses.ts";
import { saveLensAnswer } from "../src/intake/lens-answers.ts";
import { intakeStatus } from "../src/intake/intake-status.ts";
import { makeBrain } from "./fixture.ts";

function fixture(): string {
  const root = makeBrain();
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(join(root, "me", "settings.yaml"), 'called: ""\npronouns: ""\nown_words: []\nstop_word: pause\nstages_done: {}\n');
  return root;
}

test("saveLensAnswer for mindset creates me/mindset.md with stage 11 and headline privacy", () => {
  const root = fixture();
  const n = saveLensAnswer(root, "mindset", "I am slow → I am careful");
  assert.equal(n.path, "me/mindset.md");
  assert.equal(n.meta.stage, 11);
  assert.equal(n.meta.privacy, "headline");
});

test("findStage returns mindset for 11 and synthesis for 12", () => {
  assert.equal(findStage("11")?.key, "mindset");
  assert.equal(findStage("12")?.key, "synthesis");
});

test("an old settings file with synthesis done still shows mindset as not started", () => {
  const root = fixture();
  writeFileSync(join(root, "me", "settings.yaml"), 'called: ""\npronouns: ""\nown_words: []\nstop_word: pause\nstages_done: { synthesis: "2026-01-04" }\n');
  const s = intakeStatus(root);
  const synthesis = s.stages.find((x) => x.key === "synthesis");
  const mindset = s.stages.find((x) => x.key === "mindset");
  assert.equal(synthesis?.state, "done");
  assert.equal(mindset?.state, "not started");
});
