import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { recordLook, lineId } from "../src/intake/look-back.ts";
import { lookBackAllowed, relatedLines } from "../src/intake/look-back-related.ts";
import { addThread } from "../src/intake/threads.ts";
import { makeBrain } from "./fixture.ts";
import { intakeStatus, intakeStatusMarkdown } from "../src/intake/intake-status.ts";
import { lookBackList, yearlyLines } from "../src/intake/look-back-yearly.ts";

afterEach(() => delete process.env.BRAIN_TODAY);

test("a line 6 months old comes back and a newer one does not", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "values", { "2026-03-01": ["Old line"], "2026-10-01": ["New line"] });
  assert.deepEqual(
    relatedLines(root, "values", "x").map((l) => l.text),
    ["Old line"],
  );
});

test("a line that shares a word comes before one that shares nothing", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "values", { "2026-03-01": ["Enjoys managing people"], "2026-04-01": ["Likes tea"] });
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
  lensNote(root, "values", { "2026-03-01": ["Met [Sam](people/sam.md)"] });
  const shared = relatedLines(root, "values", "Saw [him](people/sam.md)")[0].shared;
  assert.ok(shared.includes("people/sam.md"));
});

test("a hard line never comes back", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "values", { "2026-03-01": ["Loss of a parent · hard", "Fine line"] });
  assert.deepEqual(
    relatedLines(root, "values", "x").map((l) => l.text),
    ["Fine line"],
  );
});

test("a settled line comes back marked settled", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "values", { "2026-03-01": ["Fine line"] });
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
  lensNote(root, "values", { "2026-10-20": ["Line"] });
  process.env.BRAIN_TODAY = "2026-10-20";
  recordLook(root, "a1b2c3d4", true);
  process.env.BRAIN_TODAY = "2026-11-04";
  assert.equal(lookBackAllowed(root), false);
});

test("lookBackAllowed is true when the last session before today had no look back", () => {
  const root = makeBrain();
  lensNote(root, "values", { "2026-10-20": ["Line"] });
  process.env.BRAIN_TODAY = "2026-10-01";
  recordLook(root, "a1b2c3d4", true);
  process.env.BRAIN_TODAY = "2026-11-04";
  assert.equal(lookBackAllowed(root), true);
});

function lensNote(root: string, slug: string, blocks: Record<string, string[]>) {
  mkdirSync(join(root, "me"), { recursive: true });
  const log = Object.entries(blocks).flatMap(([date, lines]) => [
    `## ${date}`,
    "",
    ...lines.map((l) => `- ${l}`),
    "",
  ]);
  writeFileSync(
    join(root, "me", `${slug}.md`),
    ["---", "type: Lens", `title: ${slug}`, "---", "", "# Intake log", "", ...log, "# Open threads", ""].join("\n"),
  );
}

function state(root: string, lines: Record<string, object>) {
  mkdirSync(join(root, ".brain"), { recursive: true });
  writeFileSync(join(root, ".brain", "look-back.json"), JSON.stringify({ lines, sessions: [] }));
}

const texts = (root: string) => yearlyLines(root).map((l) => l.text);

test("a now line past 182 days is ready and a values line of that age is not", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "now", { "2026-04-01": ["Busy"] });
  lensNote(root, "values", { "2026-04-01": ["Family"] });
  assert.deepEqual(texts(root), ["Busy"]);
});

test("a line that held once waits from its look date", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "people", { "2025-10-01": ["Sam"] });
  state(root, { [lineId("- Sam")]: { looked: "2026-06-01", held: 1, settled: false } });
  assert.deepEqual(texts(root), []);
});

test("a settled line is never ready", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "now", { "2020-01-01": ["Old"] });
  state(root, { [lineId("- Old")]: { looked: "2020-02-01", held: 2, settled: true } });
  assert.deepEqual(texts(root), []);
});

test("a hard line is never ready", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "now", { "2020-01-01": ["Loss · hard"] });
  assert.deepEqual(texts(root), []);
});

test("a values line that held once counts as settled", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "values", { "2020-01-01": ["Family"] });
  state(root, { [lineId("- Family")]: { looked: "2020-02-01", held: 1, settled: false } });
  assert.deepEqual(texts(root), []);
});

test("a profile line is never ready", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "profile", { "2020-01-01": ["Name"] });
  assert.deepEqual(texts(root), []);
});

test("status says a yearly look back is ready when a line is ready", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  lensNote(root, "now", { "2026-04-01": ["Busy"] });
  const st = intakeStatus(root);
  assert.equal(st.yearlyReady, true);
  assert.match(intakeStatusMarkdown(st), /A yearly look back is ready\./);
});

test("the list holds a thread with revisits and not one without", () => {
  const root = makeBrain();
  process.env.BRAIN_TODAY = "2026-11-04";
  addThread(root, { question: "Still true?", lens: "values", revisits: "a1b2c3d4" });
  addThread(root, { question: "Plain one", lens: "values" });
  assert.deepEqual(lookBackList(root).threads.map((t) => t.question), ["Still true?"]);
});
