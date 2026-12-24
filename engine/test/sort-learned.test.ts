import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { makeBrain } from "./fixture.ts";
import { loadAll } from "../src/core/files.ts";
import { guessFor } from "../src/sort/guess.ts";
import { readLearned, LEARNED_FILE } from "../src/sort/learned.ts";
import { moveLine } from "../src/capture/sorted.ts";
import { undoLast, readLog } from "../src/core/log.ts";
import { saveItem, guessItem } from "../src/capture/pull.ts";

const topic = (title: string, body: string) => `---\ntype: Topic\ntitle: ${title}\ndescription: ${title}.\n---\n\n# To-dos\n\n# Notes\n\n${body}`;
const LINE = "- 2026-10-02 · Wax the old frame";
const WORDS = "wax the old frame";

function brain(): string {
  const root = makeBrain();
  writeFileSync(join(root, "topics/cycling.md"), topic("Cycling", `${LINE}\n`));
  writeFileSync(join(root, "topics/garage.md"), topic("Garage", ""));
  return root;
}

const into = async (root: string, text: string) => (await guessFor(root, loadAll(root), text)).into;

test("S3: a fresh brain has no learned file and the guess is unchanged", async () => {
  const root = brain();
  assert.equal(existsSync(join(root, LEARNED_FILE)), false);
  assert.deepEqual(await guessFor(root, loadAll(root), WORDS), { into: null, how: "none", sure: false, people: [], re: [] });
});

test("S3: a move teaches the next add with the same words, and it survives a re-read", async () => {
  const root = brain();
  moveLine(root, "topics/cycling.md", LINE, "topics/garage.md");
  const guess = await guessFor(root, loadAll(root), "Frame: wax the old");
  assert.deepEqual({ into: guess.into, how: guess.how, sure: guess.sure }, { into: "topics/garage.md", how: "learned", sure: true });
  assert.deepEqual([...readLearned(root).values()], ["topics/garage.md"]);
  assert.match(readFileSync(join(root, LEARNED_FILE), "utf8"), /topics\/garage\.md\n$/);
});

test("S3: a later move replaces the earlier lesson", async () => {
  const root = brain();
  moveLine(root, "topics/cycling.md", LINE, "topics/garage.md");
  const moved = readFileSync(join(root, "topics/garage.md"), "utf8").split("\n").find((l) => l.includes("Wax"))!;
  moveLine(root, "topics/garage.md", moved, "topics/cycling.md");
  assert.equal(await into(root, WORDS), "topics/cycling.md");
});

test("S3: undo of the move takes back what it learned", async () => {
  const root = brain();
  moveLine(root, "topics/cycling.md", LINE, "topics/garage.md");
  const id = readLog(root)[0]!.id;
  undoLast(root, id);
  assert.equal(readLearned(root).size, 0);
  assert.equal(await into(root, WORDS), null);
});

test("S3: a helper add files on the learned subject, and a held add still waits in Unsorted", async () => {
  const root = brain();
  moveLine(root, "topics/cycling.md", LINE, "topics/garage.md");
  const guess = await guessFor(root, loadAll(root), WORDS);
  assert.equal(saveItem(root, { client_id: "l1", text: WORDS, kind: "fact" }, guess).path, "topics/garage.md");
  assert.equal(saveItem(root, { client_id: "l2", text: WORDS, kind: "fact" }, guess, true).saved, "inbox");
});

test("S3: a lesson about a key like constructor is safe, and a repeat move keeps one line", async () => {
  const root = brain();
  assert.equal((await guessFor(root, loadAll(root), "constructor")).into, null);
  moveLine(root, "topics/cycling.md", LINE, "topics/garage.md");
  const moved = readFileSync(join(root, "topics/garage.md"), "utf8").split("\n").find((l) => l.includes("Wax"))!;
  moveLine(root, "topics/garage.md", moved, "topics/cycling.md");
  assert.equal(readFileSync(join(root, LEARNED_FILE), "utf8").trim().split("\n").length, 1);
});

const CYCLING = "---\ntype: Topic\ntitle: Cycling\ndescription: The road bike and rides.\n---\n\n# Notes\n\n- 2026-10-02 · The chain skips on the big cog\n- 2026-10-09 · New tyre levers live in the saddle bag\n- 2026-10-20 · Pump the tyre to 80 psi before a long ride\n";
const COOKING = "---\ntype: Topic\ntitle: Cooking\ndescription: Food at home.\n---\n\n# Notes\n\n- 2026-10-03 · Soak the beans overnight\n- 2026-10-11 · The good knife needs a sharpen\n";

function brainWithTopics(): string {
  const root = makeBrain();
  writeFileSync(join(root, "topics/cycling.md"), CYCLING);
  writeFileSync(join(root, "topics/cooking.md"), COOKING);
  return root;
}

test("a helper add files an unnamed to-do on its nearest subject", async () => {
  const root = brainWithTopics();
  const item = { client_id: "c9b1e7a2-4f1d-4c55-9a0e-2b7d1f3c8e10", text: "tomorrow: pump the tyre and oil the chain", kind: "todo" as const };
  const result = saveItem(root, item, await guessItem(root, item, null));
  assert.deepEqual({ saved: result.saved, path: result.path }, { saved: "filed", path: "topics/cycling.md" });
  assert.match(readFileSync(join(root, "topics/cycling.md"), "utf8"), /^- \[ \] pump the tyre and oil the chain/m);
});
