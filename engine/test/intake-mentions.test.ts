import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { linkKnownNames } from "../src/intake/intake-end.ts";
import { fileIntakeTodo } from "../src/intake/intake-todo.ts";
import { loadAll } from "../src/core/files.ts";
import { makeBrain } from "./fixture.ts";

function fixture(): string {
  const root = makeBrain();
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(join(root, "me", "settings.yaml"), 'called: ""\npronouns: ""\nown_words: []\nstop_word: pause\nstages_done: {}\n');
  return root;
}

const subjectNote = (root: string, rel: string, type: string, title: string, extra = "") =>
  writeFileSync(join(root, rel), `---\ntype: ${type}\ntitle: ${title}\ndescription: Test note.\n---\n\n# To-dos\n\n# Notes\n${extra}`);

test("@Sam links", () => {
  const root = fixture();
  subjectNote(root, "people/sam.md", "Person", "Sam");
  const notes = loadAll(root);
  assert.equal(linkKnownNames(notes, "@Sam call Friday", "me/now.md"), "[Sam](../people/sam.md) call Friday");
});

test("@Sam twice links both with same target", () => {
  const root = fixture();
  subjectNote(root, "people/sam.md", "Person", "Sam");
  const notes = loadAll(root);
  assert.equal(linkKnownNames(notes, "@Sam and @Sam again", "me/now.md"), "[Sam](../people/sam.md) and [Sam](../people/sam.md) again");
});

test("@Zed with no match stays @Zed", () => {
  const root = fixture();
  subjectNote(root, "people/sam.md", "Person", "Sam");
  const notes = loadAll(root);
  assert.equal(linkKnownNames(notes, "@Zed called", "me/now.md"), "@Zed called");
});

test("an @Sam inside an existing link is not changed", () => {
  const root = fixture();
  subjectNote(root, "people/sam.md", "Person", "Sam");
  const notes = loadAll(root);
  assert.equal(linkKnownNames(notes, "[@Sam](../people/sam.md) called", "me/now.md"), "[@Sam](../people/sam.md) called");
});

test("fileIntakeTodo files a line whose with holds Sam", () => {
  const root = fixture();
  process.env.BRAIN_TODAY = "2026-11-05";
  subjectNote(root, "people/sam.md", "Person", "Sam");
  subjectNote(root, "projects/acme.md", "Project", "Acme");
  fileIntakeTodo(root, "@Sam call Friday", { when: "tomorrow", about: "acme" });
  const body = readFileSync(join(root, "projects", "acme.md"), "utf8");
  assert.match(body, /with \[Sam\]\(\.\.\/people\/sam\.md\)/);
  delete process.env.BRAIN_TODAY;
});
