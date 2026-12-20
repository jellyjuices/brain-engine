import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { check } from "../src/reports/reports.ts";
import { peopleAgain } from "../src/reports/mentions.ts";
import { makeBrain } from "./fixture.ts";

const note = (root: string, rel: string, type: string, title: string, body: string, extra = "") =>
  writeFileSync(join(root, rel), `---\ntype: ${type}\ntitle: ${title}\ndescription: Test note.\n${extra}---\n\n${body}\n`);

function brain(): string {
  const root = makeBrain();
  note(root, "people/omar.md", "Person", "Omar", "# Notes\n");
  note(root, "projects/acme.md", "Project", "Acme", "# Notes\n\n- 2026-11-01 · Omar is the co-founder.\n");
  note(root, "projects/linked.md", "Project", "Linked", "# Notes\n\n- 2026-11-01 · [Omar](../people/omar.md) said yes, and Omar again.\n");
  note(root, "projects/code.md", "Project", "Code", "# Notes\n\nSee `Omar` and [Omar](https://x.test).\n\n```\nOmar\n```\n");
  note(root, "projects/one.md", "Project", "One", "# Notes\n\n- 2026-11-01 · Lunch with Tessa soon. Tessa Park is kind.\n- Mon · talked to Priya.\n");
  note(root, "projects/three.md", "Project", "Three", "# Notes\n\n- 2026-11-03 · Tessa and Priya agreed.\n");
  note(root, "projects/two.md", "Project", "Two", "# Notes\n\n- 2026-11-02 · we saw Tessa today.\n\nThe Weather was nice. we called Priya\n");
  return root;
}
const warns = (root: string) => Object.fromEntries(check(root).map((r) => [r.path, r.issues.filter((i) => i.level === "warn").map((i) => i.message)]));

test("check warns when a subject title is plain text and not linked", () => {
  const w = warns(brain());
  assert.deepEqual(w["projects/acme.md"], ["acme.md mentions Omar, not linked."]);
  assert.equal(w["projects/linked.md"], undefined);
  assert.equal(w["projects/code.md"], undefined);
  assert.equal(w["people/omar.md"], undefined);
});

test("check ignores the inbox and the archive for plain mentions", () => {
  const root = brain();
  writeFileSync(join(root, "inbox/c.md"), "---\ntype: Capture\n---\nOmar came by");
  writeFileSync(join(root, ".archive/old.md"), "---\ntype: Note\ntitle: Old\ndescription: x.\n---\nOmar");
  const w = warns(root);
  assert.equal(w["inbox/c.md"], undefined);
  assert.equal(w[".archive/old.md"], undefined);
});

test("check warns once for a person with no note in 3+ subjects", () => {
  const all = Object.values(warns(brain())).flat();
  assert.deepEqual(["Priya shows in 3 notes, no note. Make a Person?"].filter((v) => !all.includes(v)), []);
  assert.match(all.join("\n"), /^Tessa shows in 3 notes, no note\. Make a Person\?/m);
  assert.deepEqual(all.filter((m) => /^Tessa Park/.test(m)), []);
  assert.deepEqual(all.filter((m) => /^(Omar|The|Weather|Mon)\b.*no note/.test(m)), []);
});

test("each warning kind is capped at 10 lines", () => {
  const root = makeBrain();
  const names = "Alma Boris Cedric Dagny Elias Fiona Gwen Hugo Ines Jorah Kira Lenny".split(" ");
  const met = `# Notes\n\n- 2026-11-01 · Met ${names.join(", ")}.\n`;
  note(root, "projects/a.md", "Project", "Pa", met);
  note(root, "projects/b.md", "Project", "Pb", met);
  note(root, "projects/c.md", "Project", "Pc", met);
  assert.equal(Object.values(warns(root)).flat().filter((m) => /no note/.test(m)).length, 10);
});

test("peopleAgain finds a person in new text who already shows in enough notes", () => {
  const root = brain();
  const m = peopleAgain(root, "Ask Priya about Friday. Omar agreed.");
  assert.deepEqual(m, [{ name: "Priya", notes: ["projects/one.md", "projects/three.md", "projects/two.md"] }]);
  assert.deepEqual(peopleAgain(root, "Ask Zed about Friday"), []);
  assert.deepEqual(peopleAgain(root, "Nothing here"), []);
});

function flagged(...lines: string[]): string[] {
  const root = makeBrain();
  lines.forEach((line, i) => note(root, `projects/n${i}.md`, "Project", `Proj${i}`, `# Notes\n\n- 2026-11-01 · ${line}\n`));
  return Object.values(warns(root)).flat().filter((m) => /no note/.test(m));
}
const thrice = (line: string) => [line, line, line];
const person = (name: string, count: number) => [`${name} shows in ${count} notes, no note. Make a Person?`];

const CASES: { name: string; lines: string[]; found: string[] }[] = [
  { name: "a common word that starts a sentence is not a name", lines: thrice("Harvest went well. Learning helps."), found: [] },
  { name: "a faith or nationality word is not a name", lines: thrice("Read about Buddhist art and Canadian food."), found: [] },
  { name: "an app, brand or medicine is not flagged", lines: thrice("we use Zorbex with Gridwork and bought Marlowe's Thistle tea."), found: [] },
  { name: "a thing the owner is with, saw or called is not a person", lines: thrice("help with Zorbex, saw Gridwork, an app called Loonly."), found: [] },
  { name: "a place or a language is not flagged", lines: thrice("Talk to Mac and Vancouver folks, my English is fine."), found: [] },
  { name: "a title of two words is not flagged", lines: thrice("we visit Art Fundamentals."), found: [] },
  { name: "a person in only 2 notes is not flagged", lines: ["lunch with Fiona.", "saw Fiona."], found: [] },
  { name: "a person from the first name list in 3 notes is flagged", lines: thrice("lunch with Fiona."), found: person("Fiona", 3) },
  { name: "a person with a less common name is flagged when a line treats them as one", lines: ["I told Zorana.", "Lunch, Zorana too.", "with Zorana."], found: person("Zorana", 3) },
  { name: "a person close to the owner is flagged at 2 notes", lines: ["my old friend Zorana came.", "lunch with Zorana."], found: person("Zorana", 2) },
];

for (const c of CASES) test(c.name, () => assert.deepEqual(flagged(...c.lines), c.found));
