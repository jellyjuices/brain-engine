import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildCard, cardLines, matchSubject } from "../src/reports/card.ts";
import { addDays, today } from "../src/core/notes.ts";
import { loadAll } from "../src/core/files.ts";
import { makeBrain } from "./fixture.ts";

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

test("a to-do in another note that names the subject shows its date and repeat, and an old note's to-do stays off", () => {
  const root = makeBrain();
  const re = "re [Sleep](../topics/sleep.md)";
  note(root, "topics/sleep.md", "type: Topic\ntitle: Sleep\ndescription: Sleep.", "");
  note(root, "areas/health.md", "type: Area\ntitle: Health\ndescription: Health.", `# To-dos\n\n- [ ] Wash the pillow · ${re} · due 2026-12-01 · every month\n`);
  note(root, "areas/work.md", "type: Area\ntitle: Work\ndescription: Work.\nstatus: deprecated", `# To-dos\n\n- [ ] Old idea · ${re}\n`);
  const notes = loadAll(root);
  const card = buildCard(root, notes, notes.find((x) => x.path === "topics/sleep.md")!);
  assert.deepEqual(card.todo, [{ text: "Wash the pillow", path: "areas/health.md", noteTitle: "Health", due: "2026-12-01", every: "month" }]);
});

test("a card to-do carries its priority to the app", () => {
  const root = makeBrain();
  note(root, "topics/sleep.md", "type: Topic\ntitle: Sleep\ndescription: Sleep.", "# To-dos\n\n- [ ] Book the sleep test · priority high\n- [ ] Buy a pillow\n");
  const notes = loadAll(root);
  const card = buildCard(root, notes, notes.find((x) => x.path === "topics/sleep.md")!);
  assert.deepEqual(card.todo.map((t) => [t.text, t.priority]), [["Book the sleep test", "high"], ["Buy a pillow", undefined]]);
});
