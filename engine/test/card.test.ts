import assert from "node:assert/strict";
import { test } from "node:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildCard, cardLines, matchSubject } from "../src/reports/card.ts";
import { addDays, today } from "../src/core/notes.ts";
import { loadAll } from "../src/core/files.ts";
import { makeBrain } from "./fixture.ts";
import { cardHistory, cardTodos, nextDated } from "../shared/card/index.ts";

function note(root: string, rel: string, front: string, body: string) {
  writeFileSync(join(root, rel), `---\n${front}\n---\n\n${body}\n`);
}

function doctorBrain(): string {
  const root = makeBrain();
  const visit = addDays(today(), 3);
  note(root, "people/family-doctor.md", "type: Person\ntitle: Dr. Test, family doctor\ndescription: My GP.", "# Who\n\nMy GP.\n\n# Notes\n\n- 2026-01-02 · First visit.\n");
  note(root, `events/${visit}-family-doctor.md`, `type: Event\ntitle: Family doctor visit\ndescription: Advil and sleep.\ndate: ${visit}\nstatus: upcoming\nwith: people/family-doctor.md`,
    "With [Dr. Test](../people/family-doctor.md). Background: [Health history](../resources/health-history.md).\n\n# To-dos\n\n- [ ] Ask about Advil\n\n# What happened\n");
  note(root, "resources/health-history.md", "type: Note\ntitle: Health history\ndescription: Tests and meds.", "- 2026-01-01 · Fog since 2022.\n");
  note(root, "topics/sleep.md", "type: Topic\ntitle: Sleep\ndescription: Sleep.", "# Related\n\n- [Dr. Test](../people/family-doctor.md) · treats it\n\n# To-dos\n\n- [ ] Book the sleep test · re [Dr. Test](../people/family-doctor.md)\n");
  note(root, "areas/health.md", "type: Area\ntitle: Health\ndescription: Health.", "- [Dr. Test](../people/family-doctor.md)\n\n# To-dos\n\n- [ ] An area to-do\n");
  note(root, ".archive/old-doctor.md", "type: Person\ntitle: Old family doctor\ndescription: Retired.", "");
  return root;
}

test("find doctor shows the family doctor's card with the to-do, the visit and the health history", () => {
  const root = doctorBrain();
  const notes = loadAll(root);
  const n = matchSubject(notes, "doctor")!;
  assert.equal(n.path, "people/family-doctor.md");
  const c = buildCard(root, notes, n);
  assert.deepEqual(c.todo.map((t) => t.text).sort(), ["Ask about Advil", "Book the sleep test"]);
  assert.equal(c.next?.text, "Family doctor visit");
  assert.deepEqual(c.history.map((h) => h.text), ["First visit."]);
  assert.deepEqual(c.relations.map((r) => [r.direction, r.title, r.role]), [["in", "Sleep", "treats it"]]);
  assert.deepEqual(["resources/health-history.md"].filter((p) => !c.related.map((s) => s.path).includes(p)), []);
  assert.deepEqual(c.todo.filter((t) => t.text === "An area to-do"), [], "area to-dos stay off the card");
  assert.match(cardLines(c).join("\n"), /To do\n {2}- Ask about Advil · Family doctor visit/);
});

test("the card names partners and parents by role and the other person's pronouns", () => {
  const root = makeBrain();
  note(root, "people/rory.md", "type: Person\ntitle: Rory\ndescription: Sample.\npronouns: she/her", "# People\n\n- [Theo](theo.md) · husband\n- [Pat](pat.md) · mom\n");
  note(root, "people/theo.md", "type: Person\ntitle: Theo\ndescription: Sample.\npronouns: he/him", "");
  note(root, "people/pat.md", "type: Person\ntitle: Pat\ndescription: Sample.\npronouns: they/them", "");
  const notes = loadAll(root);
  const roles = (path: string) => buildCard(root, notes, notes.find((x) => x.path === path)!).relations.map((r) => [r.title, r.role]);
  assert.deepEqual([roles("people/rory.md"), roles("people/theo.md"), roles("people/pat.md")], [
    [["Theo", "husband"], ["Pat", "parent"]],
    [["Rory", "wife"]],
    [["Rory", "daughter"]],
  ]);
});

const person = { path: "people/sam.md", title: "Sam", type: "Person", body: "# Notes\n\n- 2026-01-01 · Met\n" };
const work = {
  path: "projects/acme.md",
  title: "Acme",
  type: "Project",
  body: "# To-dos\n\n- [ ] 2026-02-01 Call · priority high · every week · with [Sam](../people/sam.md)\n- [x] Sent · with [Sam](../people/sam.md) · done 2026-01-03\n\n# Notes\n\n```\n- 2026-01-02 · [Sam](../people/sam.md) in a code block\n```\n- 2026-01-04 · Not about him\n",
};

test("card to-dos keep the date, the repeat and the priority of a to-do that names the subject", () => {
  assert.deepEqual(cardTodos([person], [work, person], person.path), [
    { text: "2026-02-01 Call", path: "projects/acme.md", noteTitle: "Acme", due: "2026-02-01", every: "week", priority: "high" },
  ]);
});

test("the next date is the first one from today on", () => {
  const events = [{ path: "events/a.md", title: "Past", due: "2026-01-01" }, { path: "events/b.md", title: "Later", due: "2026-03-01" }];
  const todo = [{ text: "Call", path: "projects/acme.md", noteTitle: "Acme", due: "2026-02-01" }];
  assert.deepEqual(nextDated(events, todo, "2026-01-02"), { date: "2026-02-01", text: "Call", path: "projects/acme.md" });
});

test("history takes dated and done lines that are about the subject, a code block included", () => {
  assert.deepEqual(cardHistory(person, [work]).map((l) => [l.date, l.text]), [
    ["2026-01-03", "Done: Sent"],
    ["2026-01-02", "[Sam](../people/sam.md) in a code block"],
    ["2026-01-01", "Met"],
  ]);
});
