import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { apiBrain, apiFor } from "./api-helpers.ts";

const PLAN = "projects/plan.md";
const SHED = "projects/garden-shed.md";
const RUN = "goals/run-far.md";
const ALEX = "people/alex-sample.md";
const LEARNED = ".sort-learned";
const STRETCH = `${PLAN}::Stretch daily`;
const WATER = `${PLAN}::Water the plants`;
const NOTE = "---\ntype: Project\ntitle: Plan\ndescription: A sample plan.\n---\n\n# To-dos\n\n- [ ] Stretch daily · re [Garden shed](garden-shed.md) · due 2026-12-01\n- [ ] Water the plants · due 2026-11-05 · every week\n- [x] Buy shoes · done 2026-11-01\n\n# Notes\n";
const ALL = { text: "Stretch each morning", priority: "high", toward: RUN, when: "2026-12-09", into: ALEX };
const MOVED = "- [ ] Stretch each morning · re [Garden shed](../projects/garden-shed.md) · toward [Run far](../goals/run-far.md) · due 2026-12-09 · priority high\n";

async function api(t: TestContext) {
  const root = apiBrain();
  writeFileSync(join(root, PLAN), NOTE);
  writeFileSync(join(root, LEARNED), "");
  writeFileSync(join(root, RUN), "---\ntype: Goal\ntitle: Run far\ndescription: Run.\nstatus: active\n---\n\n# Notes\n");
  const a = await apiFor(t, root);
  const read = (path: string) => readFileSync(join(root, path), "utf8");
  const edit = (body: object) => a.call("POST", "/api/edit-todo", body);
  return { a, read, edit };
}

test("POST /api/edit-todo saves all five fields in one write, and one Undo puts both notes back", async (t) => {
  const { a, read, edit } = await api(t);
  const before = [read(PLAN), read(ALEX), read(LEARNED)];
  const res = await edit({ ref: STRETCH, ...ALL });
  assert.deepEqual([res.status, res.data.ref], [200, `${ALEX}::Stretch each morning`]);
  assert.doesNotMatch(read(PLAN), /Stretch/);
  assert.ok(read(ALEX).includes(MOVED), read(ALEX));
  assert.equal(read(".log.jsonl").trim().split("\n").length, 1);
  await a.call("POST", "/api/undo", { id: res.data.undo_id });
  assert.deepEqual([read(PLAN), read(ALEX), read(LEARNED)], before);
});

test("a repeating to-do keeps its repeat when its words and date change", async (t) => {
  const { read, edit } = await api(t);
  const res = await edit({ ref: WATER, text: "Water the ferns", when: "tomorrow" });
  assert.deepEqual([res.status, res.data.ref], [200, `${PLAN}::Water the ferns`]);
  assert.ok(read(PLAN).includes("- [ ] Water the ferns · due 2026-11-06 · every week\n"), read(PLAN));
});

test("a second send with the same client_id gives the same ref and writes nothing", async (t) => {
  const { read, edit } = await api(t);
  const first = await edit({ ref: STRETCH, ...ALL, client_id: "todo-save-1" });
  const after = [read(PLAN), read(ALEX), read(".log.jsonl")];
  const second = await edit({ ref: STRETCH, ...ALL, client_id: "todo-save-1" });
  assert.deepEqual([second.status, second.data.ref, second.data.undo_id], [200, first.data.ref, undefined]);
  assert.deepEqual([read(PLAN), read(ALEX), read(".log.jsonl")], after);
});

const refused = [
  { body: { ...ALL, text: " " }, status: 400 },
  { body: { ...ALL, priority: "top" }, status: 400 },
  { body: { ...ALL, toward: SHED }, status: 400 },
  { body: { ...ALL, when: "2026-02-30" }, status: 400 },
  { body: { ...ALL, into: "me/../x.md" }, status: 400 },
  { body: { ...ALL, into: "people/nobody.md" }, status: 404 },
  { body: { ...ALL, ref: `${SHED}::Stretch daily` }, status: 400 },
  { body: { ref: `${PLAN}::Buy shoes`, text: "Buy boots", when: "today" }, status: 400 },
  { body: {}, status: 400 },
];

test("one bad value, or a to-do that moved away, changes nothing", async (t) => {
  const { read, edit } = await api(t);
  const before = [read(PLAN), read(ALEX), read(SHED)];
  const replies = await Promise.all(refused.map(({ body }) => edit({ ref: STRETCH, ...body })));
  assert.deepEqual(replies.map((r) => r.status), refused.map((c) => c.status));
  const same = await edit({ ref: STRETCH, text: "Stretch daily", when: "2026-12-01", priority: "normal", into: PLAN });
  assert.deepEqual([same.status, same.data.ref, same.data.undo_id], [200, STRETCH, undefined]);
  assert.deepEqual([read(PLAN), read(ALEX), read(SHED)], before);
});
