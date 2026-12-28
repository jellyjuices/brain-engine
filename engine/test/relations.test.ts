import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { loopsOf } from "../src/todos/todos.ts";
import { readNote } from "../src/core/files.ts";
import { parseRelationLine, relationsIn } from "../shared/relations/index.ts";
import { search } from "../src/core/search.ts";
import { relationsOf, todosNaming } from "../src/core/index-links.ts";
import { makeBrain } from "./fixture.ts";

function note(root: string, rel: string, type: string, title: string, body: string) {
  writeFileSync(join(root, rel), `---\ntype: ${type}\ntitle: ${title}\ndescription: ${title} note.\n---\n\n${body}\n`);
}

test("a relation line gives the link, role and time", () => {
  assert.deepEqual(parseRelationLine("projects/acme.md", "# People", "- [Omar](../people/omar.md) · co-founder · since 2025"), {
    from: "projects/acme.md", to: "people/omar.md", heading: "People", role: "co-founder", time: "since 2025",
  });
  assert.deepEqual(parseRelationLine("projects/acme.md", "# People", "- [Omar](../people/omar.md)"), { from: "projects/acme.md", to: "people/omar.md", heading: "People" });
  assert.equal(parseRelationLine("projects/x.md", "# People", "- Omar · co-founder"), null);
  assert.equal(parseRelationLine("projects/x.md", "# People", "- [Omar](../people/omar.md) said hi"), null);
});

test("a relation line with extra spaces after the dash still reads", () => {
  assert.equal(parseRelationLine("projects/acme.md", "# People", "-  [Omar](../people/omar.md) · co-founder")?.role, "co-founder");
});

test("a line that links to a web page is not a relation", () => {
  assert.equal(parseRelationLine("projects/acme.md", "# People", "- [Omar](https://example.com/omar.md) · co-founder"), null);
});

test("goals and decisions under their own headings are relations", () => {
  const body = "# Goals\n\n- [Run far](../goals/run-far.md)\n\n# Decisions\n\n- [Which shed](../decisions/which-shed.md)\n";
  assert.deepEqual(relationsIn({ path: "projects/acme.md", body }).map((r) => [r.to, r.heading]), [["goals/run-far.md", "Goals"], ["decisions/which-shed.md", "Decisions"]]);
});

test("relations are read only under relation headings", () => {
  const root = makeBrain();
  note(root, "projects/acme.md", "Project", "Acme", "# Summary\n\n- [Mom](../people/mom.md) · not a relation\n\n# People\n\n- [Omar](../people/omar.md) · co-founder\n\n# Groups\n\n- [Studio](../groups/studio.md)\n");
  const rels = relationsIn(readNote(root, "projects/acme.md"));
  assert.deepEqual(rels.map((r) => [r.to, r.heading, r.role]), [["people/omar.md", "People", "co-founder"], ["groups/studio.md", "Groups", undefined]]);
});

test("the index finds relations both ways and to-dos that name a subject", async () => {
  const root = makeBrain();
  note(root, "people/omar.md", "Person", "Omar", "# Notes\n");
  note(root, "topics/advil.md", "Topic", "Advil", "# Summary\n");
  note(root, "projects/acme.md", "Project", "Acme", "# People\n\n- [Omar](../people/omar.md) · co-founder · since 2025\n");
  note(root, "areas/health.md", "Area", "Health", "# To-dos\n\n- [ ] Ask about Advil · re [Advil](../topics/advil.md)\n- [x] Old one · re [Advil](../topics/advil.md) · done 2026-01-01\n");
  assert.deepEqual(loopsOf(readNote(root, "areas/health.md"))[0].subjects, ["topics/advil.md"]);

  const omar = relationsOf(root, "people/omar.md");
  assert.equal(omar.out.length, 0);
  assert.deepEqual(omar.in.map((r) => [r.from, r.role, r.time]), [["projects/acme.md", "co-founder", "since 2025"]]);
  assert.deepEqual(relationsOf(root, "projects/acme.md").out.map((r) => r.to), ["people/omar.md"]);

  assert.deepEqual(todosNaming(root, "topics/advil.md", { done: false }), [{ path: "areas/health.md", text: "Ask about Advil", done: false }]);
  assert.equal(todosNaming(root, "topics/advil.md").length, 2);

  note(root, "projects/acme.md", "Project", "Acme", "# People\n");
  const later = 4_102_444_800;
  (await import("node:fs")).utimesSync(join(root, "projects/acme.md"), later, later);
  assert.equal(relationsOf(root, "people/omar.md").in.length, 0);
});

test("the engine reads @names in a to-do as people, and only links as subjects", () => {
  const root = makeBrain();
  note(root, "topics/house.md", "Topic", "House", "# To-dos\n\n- [ ] Call @Robin 2026-12-01 · with [Sam](../people/sam.md)\n- [ ] Buy milk\n");
  const seen = loopsOf(readNote(root, "topics/house.md")).map((l) => [l.text, l.due, l.with, l.subjects]);
  assert.deepEqual(seen, [
    ["Call @Robin 2026-12-01", "2026-12-01", ["[Sam](../people/sam.md)", "Robin"], ["people/sam.md"]],
    ["Buy milk", undefined, undefined, undefined],
  ]);
});

test("find ranks archived notes last", () => {
  const root = makeBrain();
  note(root, ".archive/old-dentist.md", "Note", "Dentist dentist dentist", "dentist dentist dentist");
  note(root, "resources/dentist.md", "Note", "Dentist plan", "Book a visit.");
  const hits = search(root, "dentist");
  assert.deepEqual(hits.map((h) => h.path), ["resources/dentist.md", ".archive/old-dentist.md"]);
  assert.deepEqual(search(root, "").map((h) => h.path).at(-1), ".archive/old-dentist.md");
});
