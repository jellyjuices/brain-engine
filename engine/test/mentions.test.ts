import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { check } from "../src/reports/reports.ts";
import { secondMentions } from "../src/reports/mentions.ts";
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

test("check warns once for a name with no note in 2+ subjects, and guesses the kind", () => {
  const all = Object.values(warns(brain())).flat();
  assert.deepEqual(["Priya shows in 2 notes, no note. Make a Person?"].filter((v) => !all.includes(v)), []);
  assert.match(all.join("\n"), /^Tessa shows in 2 notes, no note\. Make a Person\?/m);
  assert.deepEqual(all.filter((m) => /^Tessa Park/.test(m)), []);
  assert.deepEqual(all.filter((m) => /^(Omar|The|Weather|Mon)\b.*no note/.test(m)), []);
});

test("a name that is more than a first name asks who, where, doing, have, or know", () => {
  const root = brain();
  note(root, "projects/three.md", "Project", "Three", "# Notes\n\n- 2026-11-03 · we visit Art Fundamentals.\n");
  note(root, "projects/four.md", "Project", "Four", "# Notes\n\n- 2026-11-03 · we joined Art Fundamentals.\n");
  const all = Object.values(warns(root)).flat();
  assert.deepEqual(["Art Fundamentals shows in 2 notes, no note. Make one? Who, where, doing, have, or know?"].filter((w) => !all.includes(w)), []);
});

test("each warning kind is capped at 10 lines", () => {
  const root = makeBrain();
  const names = "Alma Boris Cedric Dagny Elias Fiona Gwen Hugo Ines Jorah Kira Lenny".split(" ");
  const met = `# Notes\n\n- 2026-11-01 · Met ${names.join(", ")}.\n`;
  note(root, "projects/a.md", "Project", "Pa", met);
  note(root, "projects/b.md", "Project", "Pb", met);
  assert.equal(Object.values(warns(root)).flat().filter((m) => /no note/.test(m)).length, 10);
});

test("secondMentions finds a name in new text that already shows in a note", () => {
  const root = brain();
  const m = secondMentions(root, "Ask Priya about Friday. Omar agreed.");
  assert.deepEqual(m.map((x) => [x.name, x.suggest, x.notes]), [["Priya", "Person", ["projects/one.md", "projects/two.md"]]]);
  assert.deepEqual(secondMentions(root, "Ask Zed about Friday"), []);
  assert.deepEqual(secondMentions(root, "Nothing here"), []);
});

function twoNotes(first: string, second: string, third = ""): string[] {
  const root = makeBrain();
  note(root, "projects/a.md", "Project", "Pa", `# Notes\n\n${first}\n`);
  note(root, "projects/b.md", "Project", "Pb", `# Notes\n\n${second}\n`);
  if (third) note(root, "projects/c.md", "Project", "Pc", `# Notes\n\n${third}\n`);
  return Object.values(warns(root)).flat().filter((m) => /no note/.test(m));
}

test("a common word capitalised only at the start of a sentence is not a name", () => {
  const found = twoNotes("Harvest went well.\nLearning helps.", "Harvest was late.\nLearning again.", "We should harvest early.");
  assert.deepEqual(found, []);
});

test("a faith or nationality word is not a name", () => {
  const found = twoNotes("- 2026-11-01 · Read about Buddhist art and Canadian food.", "- 2026-11-02 · More on the Buddhist calendar, Canadian dishes.");
  assert.deepEqual(found, []);
});

test("a small leading word is trimmed from a name", () => {
  const found = twoNotes("- 2026-11-01 · Off Gridwork is hard.", "- 2026-11-02 · we love Off Gridwork soon.");
  assert.deepEqual(found, ["Gridwork shows in 2 notes, no note. Make one? Who, where, doing, have, or know?"]);
});

test("a possessive name stays whole and its last word is not split off", () => {
  const found = twoNotes("- 2026-11-01 · we bought Marlowe's Thistle tea.", "- 2026-11-02 · we want more Marlowe's Thistle tea, and Thistle again.");
  assert.deepEqual(found, ["Marlowe's Thistle shows in 2 notes, no note. Make one? Who, where, doing, have, or know?"]);
});

test("a name with no cue and no first name is not called a Person", () => {
  const found = twoNotes("- 2026-11-01 · Zorbex is back.", "- 2026-11-02 · Zorbex again.");
  assert.deepEqual(found, ["Zorbex shows in 2 notes, no note. Make one? Who, where, doing, have, or know?"]);
});

test("a first name list hit is called a Person", () => {
  const found = twoNotes("- 2026-11-01 · Fiona is back.", "- 2026-11-02 · Fiona again.");
  assert.deepEqual(found, ["Fiona shows in 2 notes, no note. Make a Person?"]);
});

test("languages and place words are not guessed as a Person", () => {
  const root = makeBrain();
  const talk = "# Notes\n\n- 2026-11-01 · Talk to Mac and Vancouver folks, my English is fine, French too.\n";
  note(root, "projects/a.md", "Project", "Pa", talk);
  note(root, "projects/b.md", "Project", "Pb", talk);
  const all = Object.values(warns(root)).flat();
  assert.deepEqual(all.filter((m) => /^(Mac|English|French)\b/.test(m)), []);
  assert.deepEqual(["Vancouver shows in 2 notes, no note. Make one? Who, where, doing, have, or know?"].filter((w) => !all.includes(w)), []);
});
