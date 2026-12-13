import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readSettings } from "../src/intake/lenses.ts";
import { markStage, selfScoped, workScoped } from "../src/intake/scoped.ts";
import { saveLensAnswer } from "../src/intake/lens-answers.ts";
import { setLensPrivacy } from "../src/intake/lenses.ts";
import { makeBrain } from "./fixture.ts";

afterEach(() => delete process.env.BRAIN_TODAY);

function fixture(): string {
  const root = makeBrain();
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(join(root, "me", "settings.yaml"), 'called: ""\npronouns: ""\nown_words: []\nstop_word: pause\nstages_done: {}\n');
  return root;
}

test("a fresh brain: workScoped has line 4 ok false and lines 2 and 7 ok null", () => {
  const root = fixture();
  const lines = workScoped(root);
  assert.equal(lines[3].ok, false, "line 4 (values) is false on a fresh brain");
  assert.equal(lines[1].ok, null, "line 2 is null");
  assert.equal(lines[6].ok, null, "line 7 is null");
});

test("three values lines make line 4 ok true", () => {
  const root = fixture();
  process.env.BRAIN_TODAY = "2026-11-04";
  saveLensAnswer(root, "values", "First value", { frame: "work" });
  saveLensAnswer(root, "values", "Second value", { frame: "work" });
  saveLensAnswer(root, "values", "Third value", { frame: "work" });
  delete process.env.BRAIN_TODAY;
  const lines = workScoped(root);
  assert.equal(lines[3].ok, true, "line 4 is true with three work lines");
});

test("markStage work-scoped on a fresh brain throws and leaves stages_done without work-scoped", () => {
  const root = fixture();
  assert.throws(() => markStage(root, "work-scoped"), /Work is not scoped yet/);
  const sd = readSettings(root).stages_done as Record<string, string> | undefined;
  assert.equal(sd?.["work-scoped"], undefined);
});

test("when lines 1, 3, 4, 5 and 6 pass, markStage writes tracks_done.work and stages_done.work-scoped", () => {
  const root = fixture();
  process.env.BRAIN_TODAY = "2026-11-04";
  saveLensAnswer(root, "values", "First value", { frame: "work" });
  saveLensAnswer(root, "values", "Second value", { frame: "work" });
  saveLensAnswer(root, "values", "Third value", { frame: "work" });
  saveLensAnswer(root, "day", "Woke at 7.", { frame: "work" });
  saveLensAnswer(root, "future", "Fear: failure. Wish: freedom.", { frame: "work" });
  delete process.env.BRAIN_TODAY;
  const stage = markStage(root, "work-scoped");
  assert.equal(stage.key, "work-scoped");
  const settings = readSettings(root);
  const sd = settings.stages_done as Record<string, string> | undefined;
  assert.ok(sd?.["work-scoped"]);
  const td = settings.tracks_done as Record<string, string> | undefined;
  assert.ok(td?.work);
});

test("marking stages 1 to 7 done one by one writes tracks_done.self only after the seventh", () => {
  const root = fixture();
  const settings = readSettings(root);
  const td = settings.tracks_done as Record<string, string> | undefined;
  assert.equal(td?.self, undefined);
  process.env.BRAIN_TODAY = "2026-11-04";
  for (let i = 1; i <= 6; i++) {
    markStage(root, String(i));
    const s = readSettings(root);
    const td2 = s.tracks_done as Record<string, string> | undefined;
    assert.equal(td2?.self, undefined, `not yet at stage ${i}`);
  }
  markStage(root, "7");
  const finalSettings = readSettings(root);
  const td3 = finalSettings.tracks_done as Record<string, string> | undefined;
  assert.ok(td3?.self, "self track done after stage 7");
  delete process.env.BRAIN_TODAY;
});

test("a self stage whose lens privacy is skip counts as done for selfScoped", () => {
  const root = fixture();
  setLensPrivacy(root, "now", "skip");
  setLensPrivacy(root, "day", "skip");
  setLensPrivacy(root, "people", "skip");
  setLensPrivacy(root, "values", "skip");
  setLensPrivacy(root, "wellbeing", "skip");
  assert.equal(selfScoped(root), true);
});
