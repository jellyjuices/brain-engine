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

const OLD = "- Family comes first";

function fixture(): string {
  const root = makeBrain();
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(
    join(root, "me", "settings.yaml"),
    "called: \"\"\npronouns: \"\"\nown_words: []\nstop_word: pause\nstages_done: {}\n",
  );
  writeFileSync(join(root, "me", "values.md"), `---\ntype: Lens\ntitle: Values\n---\n\n# What we know\n\n# Intake log\n\n## 2026-10-01\n\n${OLD}\n\n# Open threads\n`);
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

function revisit(text: string, held: boolean, day = "2026-11-04", root = fixture()) {
  process.env.BRAIN_TODAY = day;
  saveLensAnswer(root, "values", text, { revisits: lineId(OLD), held });
  return root;
}

test("a held save adds a line that names the old one, and leaves the old line unchanged", () => {
  const content = readFileSync(join(revisit("Family still matters", true), "me/values.md"), "utf8");
  assert.match(content, new RegExp(` · revisits ${lineId(OLD)} · held`));
  assert.ok(content.includes(`${OLD}\n`));
});

test("two held saves settle the line, and two saves on one day are one session", () => {
  const root = revisit("Family still matters", true);
  revisit("Family is still the priority", true, "2026-11-04", root);
  const lb = readLookBack(root);
  assert.deepEqual([lb.lines[lineId(OLD)].settled, lb.sessions], [true, ["2026-11-04"]]);
});

test("a changed save after a held save takes held back to 0", () => {
  const root = revisit("Family still matters", true);
  revisit("I care about work too", false, "2026-11-05", root);
  const line = readLookBack(root).lines[lineId(OLD)];
  assert.deepEqual([line.held, line.settled], [0, false]);
});

test("a save that revisits an unknown id is refused", () => {
  assert.throws(() => saveLensAnswer(fixture(), "values", "new line", { revisits: "00000000", held: true }), /No values line has the id/);
});
