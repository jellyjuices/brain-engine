import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadAll } from "../src/core/files.ts";
import { undo } from "../src/todos/undo.ts";
import { addNeverSubject, NEVER_PATH, neverSubjects } from "../src/intake/never-subjects.ts";
import { saveSubject } from "../src/intake/subject-save.ts";
import { intakePrompts } from "../src/intake/subjects.ts";
import { allIssues } from "../src/reports/check-issues.ts";
import { peopleAgain, peopleToAdd } from "../src/reports/mentions.ts";
import { nameWords, namesIn } from "../src/reports/names.ts";
import { makeBrain } from "./fixture.ts";

const note = (root: string, rel: string, title: string, body: string) =>
  writeFileSync(
    join(root, rel),
    `---\ntype: Project\ntitle: ${title}\ndescription: Test note.\n---\n\n# Notes\n\n${body}\n`,
  );

function listed(text: string): string {
  const root = makeBrain();
  mkdirSync(join(root, ".brain"), { recursive: true });
  writeFileSync(join(root, NEVER_PATH), text);
  return root;
}

const noNoteWarnings = (root: string) =>
  allIssues(root, loadAll(root)).filter(([, issue]) => issue.message.startsWith("Priya shows in"));

const names = (list: string, body: string) => namesIn(body, nameWords(listed(list), []));

const listCases = [
  { name: "case does not matter", list: "SPRING\n", body: "we like Spring here", found: [] },
  {
    name: "blank lines and spaces are skipped",
    list: "\n   Spring  \n\n",
    body: "we like Spring here",
    found: [],
  },
  {
    name: "a phrase of two words is one entry",
    list: "spring  garden\n",
    body: "we like Spring Garden here",
    found: [],
  },
  {
    name: "a listed word inside a longer name keeps the longer name",
    list: "Spring\n",
    body: "we like Spring Garden here",
    found: ["Spring Garden"],
  },
  {
    name: "a possessive matches the word",
    list: "Spring\n",
    body: "we like Spring's light",
    found: [],
  },
  {
    name: "a word with accents matches",
    list: "orléans\nzoë\n",
    body: "we saw Orléans and Zoë",
    found: [],
  },
  {
    name: "accents typed as two marks match",
    list: "Zoë\n".normalize("NFD"),
    body: "we saw Zoë",
    found: [],
  },
  {
    name: "a name with accents is read whole",
    list: "",
    body: "we saw Élodie there",
    found: ["Élodie"],
  },
];

for (const c of listCases) test(c.name, () => assert.deepEqual(names(c.list, c.body), c.found));

test("no file means no word is left out", () => {
  const root = makeBrain();
  assert.deepEqual(namesIn("we like Spring here", nameWords(root, [])), ["Spring"]);
});

test("a listed word gets no question", () => {
  const root = listed("Omar\n");
  assert.equal(intakePrompts(root, "My friend Omar called.").ask, undefined);
});

test("a listed word gets no second-mention offer and no check warning", () => {
  const root = makeBrain();
  for (const n of ["one", "two", "three"])
    note(root, `projects/${n}.md`, n, "- 2026-11-01 · Lunch with Priya soon.");
  assert.equal(peopleToAdd(loadAll(root), root).length, 1);
  assert.equal(peopleAgain(root, "Ask Priya about it.").length, 1);
  assert.equal(noNoteWarnings(root).length, 1);
  addNeverSubject(root, "Priya");
  assert.deepEqual(noNoteWarnings(root), []);
  assert.deepEqual(peopleToAdd(loadAll(root), root), []);
  assert.deepEqual(peopleAgain(root, "Ask Priya about it."), []);
});

test("the not-a-subject answer lists the word once, and undo takes it off", () => {
  const root = listed("Autumn");
  assert.equal(saveSubject(root, { name: "Spring", type: "none" }).never, "Spring");
  saveSubject(root, { name: "spring", type: "None" });
  assert.equal(readFileSync(join(root, NEVER_PATH), "utf8"), "Autumn\nSpring\n");
  undo(root);
  assert.deepEqual([...neverSubjects(root)], ["autumn"]);
});

test("undo of the first word takes the file away", () => {
  const root = makeBrain();
  saveSubject(root, { name: "Spring", type: "none" });
  undo(root);
  assert.equal(existsSync(join(root, NEVER_PATH)), false);
});

test("not a subject takes the word only", () => {
  const root = makeBrain();
  assert.throws(
    () => saveSubject(root, { name: "Spring", type: "none", fact: "Warm." }),
    /takes the word only/,
  );
  assert.equal(existsSync(join(root, NEVER_PATH)), false);
});

test("a listed word can still become a subject, and the note wins", () => {
  const root = listed("Spring\n");
  assert.equal(
    saveSubject(root, { name: "Spring", type: "topic", description: "A season." }).path,
    "topics/spring.md",
  );
});
