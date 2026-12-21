import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { recordLook } from "../src/intake/look-back.ts";
import { lookBackAllowed, relatedLines } from "../src/intake/look-back-related.ts";
import { addThread, listThreads } from "../src/intake/threads.ts";
import { makeBrain } from "./fixture.ts";

afterEach(() => delete process.env.BRAIN_TODAY);

function lensNote(root: string, blocks: Record<string, string[]>) {
  mkdirSync(join(root, "me"), { recursive: true });
  const log = Object.entries(blocks).flatMap(([date, lines]) => [
    `## ${date}`,
    "",
    ...lines.map((l) => `- ${l}`),
    "",
  ]);
  writeFileSync(
    join(root, "me", "values.md"),
    [
      "---",
      "type: Lens",
      "title: Values",
      "---",
      "",
      "# Intake log",
      "",
      ...log,
      "# Open threads",
      "",
    ].join("\n"),
  );
}

test("a line 6 months old comes back and a newer one does not", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, { "2026-03-01": ["Old line"], "2026-10-01": ["New line"] });
  assert.deepEqual(
    relatedLines(root, "values", "x").map((l) => l.text),
    ["Old line"],
  );
});

test("a line that shares a word comes before one that shares nothing", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, { "2026-03-01": ["Enjoys managing people"], "2026-04-01": ["Likes tea"] });
  const lines = relatedLines(root, "values", "I dislike managing now");
  assert.deepEqual(
    lines.map((l) => l.text),
    ["Enjoys managing people", "Likes tea"],
  );
  assert.deepEqual(lines[0].shared, ["managing"]);
  assert.deepEqual(lines[1].shared, []);
});

test("a line that shares a link target lists it", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, { "2026-03-01": ["Met [Sam](people/sam.md)"] });
  const shared = relatedLines(root, "values", "Saw [him](people/sam.md)")[0].shared;
  assert.ok(shared.includes("people/sam.md"));
});

test("a hard line never comes back", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, { "2026-03-01": ["Loss of a parent · hard", "Fine line"] });
  assert.deepEqual(
    relatedLines(root, "values", "x").map((l) => l.text),
    ["Fine line"],
  );
});

test("a settled line comes back marked settled", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, { "2026-03-01": ["Fine line"] });
  const id = relatedLines(root, "values", "x")[0].id;
  recordLook(root, id, true);
  recordLook(root, id, true);
  assert.equal(relatedLines(root, "values", "x")[0].settled, true);
});

test("a lens with no intake log gives an empty list", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  assert.deepEqual(relatedLines(root, "values", "x"), []);
});

test("lookBackAllowed is true on a new brain", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  assert.equal(lookBackAllowed(root), true);
});

test("lookBackAllowed is false after a look today", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  recordLook(root, "a1b2c3d4", true);
  assert.equal(lookBackAllowed(root), false);
});

test("lookBackAllowed is false when the last session before today had a look back", () => {
  const root = makeBrain();
  lensNote(root, { "2026-10-20": ["Line"] });
  process.env.BRAIN_TODAY = "2026-10-20";
  recordLook(root, "a1b2c3d4", true);
  process.env.BRAIN_TODAY = "2026-11-04";
  assert.equal(lookBackAllowed(root), false);
});

test("lookBackAllowed is true when the last session before today had no look back", () => {
  const root = makeBrain();
  lensNote(root, { "2026-10-20": ["Line"] });
  process.env.BRAIN_TODAY = "2026-10-01";
  recordLook(root, "a1b2c3d4", true);
  process.env.BRAIN_TODAY = "2026-11-04";
  assert.equal(lookBackAllowed(root), true);
});

test("a thread added with revisits keeps the line id", () => {
  const root = makeBrain();
  addThread(root, { question: "Do you still want that?", lens: "values", revisits: "a1b2c3d4" });
  assert.equal(listThreads(root, { lens: "values" })[0].revisits, "a1b2c3d4");
});

test("a thread added without revisits has none", () => {
  const root = makeBrain();
  addThread(root, { question: "Plain question", lens: "values" });
  assert.equal(listThreads(root, { lens: "values" })[0].revisits, undefined);
});
