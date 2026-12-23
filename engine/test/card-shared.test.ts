import { test } from "node:test";
import assert from "node:assert/strict";
import { cardHistory, cardTodos, nextDated } from "../shared/card/index.ts";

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
