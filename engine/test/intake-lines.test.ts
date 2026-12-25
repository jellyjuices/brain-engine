import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { linkKnownNames } from "../src/intake/intake-end.ts";
import { fileIntakeTodo } from "../src/intake/intake-todo.ts";
import { loadAll } from "../src/core/files.ts";
import { saveLensAnswer } from "../src/intake/lens-answers.ts";
import { makeBrain } from "./fixture.ts";

function fixture(): string {
  const root = makeBrain();
  mkdirSync(join(root, "me"), { recursive: true });
  writeFileSync(join(root, "me", "settings.yaml"), 'called: ""\npronouns: ""\nown_words: []\nstop_word: pause\nstages_done: {}\n');
  return root;
}

const subjectNote = (root: string, rel: string, type: string, title: string, extra = "") =>
  writeFileSync(join(root, rel), `---\ntype: ${type}\ntitle: ${title}\ndescription: Test note.\n---\n\n# To-dos\n\n# Notes\n${extra}`);

const mentions = [
  { text: "@Sam and @Sam again", linked: "[Sam](../people/sam.md) and [Sam](../people/sam.md) again", path: "me/now.md" },
  { text: "@Zed called", linked: "@Zed called", path: "me/now.md" },
  { text: "[@Sam](../people/sam.md) called", linked: "[@Sam](../people/sam.md) called", path: "me/now.md" },
  { text: "[Sam](../people/sam.md) and Sam", linked: "[Sam](../people/sam.md) and Sam", path: "me/people.md" },
  { text: "Money is tight.", linked: "Money is tight.", path: "me/now.md" },
];

test("linking known names links each @name and leaves unknown names, existing links and area words alone", () => {
  const root = fixture();
  subjectNote(root, "people/sam.md", "Person", "Sam");
  const notes = loadAll(root);
  assert.deepEqual(mentions.map((c) => linkKnownNames(notes, c.text, c.path)), mentions.map((c) => c.linked));
});

test("a to-do with an @name is filed with that person", () => {
  const root = fixture();
  process.env.BRAIN_TODAY = "2026-11-05";
  subjectNote(root, "people/sam.md", "Person", "Sam");
  subjectNote(root, "projects/acme.md", "Project", "Acme");
  fileIntakeTodo(root, "@Sam call Friday", { when: "tomorrow", about: "acme" });
  assert.match(readFileSync(join(root, "projects", "acme.md"), "utf8"), /with \[Sam\]\(\.\.\/people\/sam\.md\)/);
  delete process.env.BRAIN_TODAY;
});

test("a lens line saved with frame work ends with · work, one with no frame does not, and another frame is refused", () => {
  const root = fixture();
  saveLensAnswer(root, "values", "Clients come to me for calm.", { frame: "work" });
  const note = saveLensAnswer(root, "values", "I like slow mornings.");
  assert.match(note.body, /- Clients come to me for calm\. · work/);
  assert.match(note.body, /- I like slow mornings\.(?! · work)/);
  assert.throws(() => saveLensAnswer(root, "values", "Calm.", { frame: "home" as "work" }), /frame must be work/);
});
