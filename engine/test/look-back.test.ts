import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { saveLensAnswer } from "../src/intake/lens-answers.ts";
import {
  lineId,
  lensLines,
  readLookBack,
} from "../src/intake/look-back.ts";
import { makeBrain } from "./fixture.ts";

afterEach(() => delete process.env.BRAIN_TODAY);

function fixture(): string {
  const root = makeBrain();
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(
    join(root, "me", "settings.yaml"),
    "called: \"\"\npronouns: \"\"\nown_words: []\nstop_word: pause\nstages_done: {}\n",
  );
  return root;
}

test("lineId returns the first 8 hex chars of the sha1", () => {
  const id = lineId("hello world");
  assert.equal(id.length, 8);
  assert.match(id, /^[0-9a-f]{8}$/);
});

test("lensLines on a note with two dated blocks gives each line its block date", () => {
  const root = makeBrain();
  const rel = "me/values.md";
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(
    join(root, rel),
    [
      "---",
      "type: Lens",
      "title: Values",
      "---",
      "",
      "# What we know",
      "",
      "# Intake log",
      "",
      "## 2026-10-01",
      "",
      "- Family comes first",
      "",
      "## 2026-11-04 session 2",
      "",
      "- Career growth matters most",
      "",
      "# Open threads",
      "",
    ].join("\n"),
  );
  const lines = lensLines(root, "values");
  assert.equal(lines.length, 2);
  assert.equal(lines[0].date, "2026-10-01");
  assert.equal(lines[0].text, "Family comes first");
  assert.equal(lines[1].date, "2026-11-04");
  assert.equal(lines[1].text, "Career growth matters most");
});

test("lensLines returns empty for a missing note", () => {
  const root = makeBrain();
  const lines = lensLines(root, "values");
  assert.equal(lines.length, 0);
});

test("a save with revisits and held true adds a matching line and leaves the old line unchanged", () => {
  const root = fixture();
  process.env.BRAIN_TODAY = "2026-11-04";
  const rel = "me/values.md";
  const oldId = lineId("- Family comes first");
  writeFileSync(
    join(root, rel),
    [
      "---",
      "type: Lens",
      "title: Values",
      "---",
      "",
      "# What we know",
      "",
      "# Intake log",
      "",
      "## 2026-10-01",
      "",
      "- Family comes first",
      "",
      "# Open threads",
      "",
    ].join("\n"),
  );
  saveLensAnswer(root, "values", "Family still matters", {
    revisits: oldId,
    held: true,
  });
  const content = readFileSync(join(root, rel), "utf8");
  assert.match(content, new RegExp(` · revisits ${oldId} · held`));
  assert.ok(content.includes("- Family comes first\n"));
});

test("two held saves on the same id make settled true", () => {
  const root = fixture();
  process.env.BRAIN_TODAY = "2026-11-04";
  const rel = "me/values.md";
  const oldId = lineId("- Family comes first");
  writeFileSync(
    join(root, rel),
    [
      "---",
      "type: Lens",
      "title: Values",
      "---",
      "",
      "# What we know",
      "",
      "# Intake log",
      "",
      "## 2026-10-01",
      "",
      "- Family comes first",
      "",
      "# Open threads",
      "",
    ].join("\n"),
  );
  saveLensAnswer(root, "values", "Family still matters", {
    revisits: oldId,
    held: true,
  });
  process.env.BRAIN_TODAY = "2026-11-05";
  saveLensAnswer(root, "values", "Family is still the priority", {
    revisits: oldId,
    held: true,
  });
  const lb = readLookBack(root);
  assert.equal(lb.lines[oldId].settled, true);
});

test("a changed save after one held save gives held 0 and settled false", () => {
  const root = fixture();
  process.env.BRAIN_TODAY = "2026-11-04";
  const rel = "me/values.md";
  const oldId = lineId("- Family comes first");
  writeFileSync(
    join(root, rel),
    [
      "---",
      "type: Lens",
      "title: Values",
      "---",
      "",
      "# What we know",
      "",
      "# Intake log",
      "",
      "## 2026-10-01",
      "",
      "- Family comes first",
      "",
      "# Open threads",
      "",
    ].join("\n"),
  );
  saveLensAnswer(root, "values", "Family still matters", {
    revisits: oldId,
    held: true,
  });
  process.env.BRAIN_TODAY = "2026-11-05";
  saveLensAnswer(root, "values", "I care about work too", {
    revisits: oldId,
    held: false,
  });
  const lb = readLookBack(root);
  assert.equal(lb.lines[oldId].held, 0);
  assert.equal(lb.lines[oldId].settled, false);
});

test("an unknown id throws", () => {
  const root = fixture();
  process.env.BRAIN_TODAY = "2026-11-04";
  const rel = "me/values.md";
  writeFileSync(
    join(root, rel),
    [
      "---",
      "type: Lens",
      "title: Values",
      "---",
      "",
      "# What we know",
      "",
      "# Intake log",
      "",
      "## 2026-10-01",
      "",
      "- Family comes first",
      "",
      "# Open threads",
      "",
    ].join("\n"),
  );
  assert.throws(
    () =>
      saveLensAnswer(root, "values", "new line", {
        revisits: "00000000",
        held: true,
      }),
    /No values line has the id/,
  );
});

test("sessions holds today once after two saves on the same day", () => {
  const root = fixture();
  process.env.BRAIN_TODAY = "2026-11-04";
  const rel = "me/values.md";
  const oldId = lineId("- Family comes first");
  writeFileSync(
    join(root, rel),
    [
      "---",
      "type: Lens",
      "title: Values",
      "---",
      "",
      "# What we know",
      "",
      "# Intake log",
      "",
      "## 2026-10-01",
      "",
      "- Family comes first",
      "",
      "# Open threads",
      "",
    ].join("\n"),
  );
  saveLensAnswer(root, "values", "Family still matters", {
    revisits: oldId,
    held: true,
  });
  saveLensAnswer(root, "values", "Family is still the priority", {
    revisits: oldId,
    held: true,
  });
  const lb = readLookBack(root);
  assert.equal(lb.sessions.length, 1);
  assert.equal(lb.sessions[0], "2026-11-04");
});
