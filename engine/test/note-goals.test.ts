import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { startApi, apiBrain } from "./api-helpers.ts";

const SHED = "projects/garden-shed.md";

function put(root: string, rel: string, front: string, body: string) {
  writeFileSync(join(root, rel), `---\n${front}\n---\n\n${body}`);
}

function linkedBrain(): string {
  const root = apiBrain();
  mkdirSync(join(root, "goals"), { recursive: true });
  put(root, "goals/run-far.md", "type: Goal\ntitle: Run far\nstatus: active\nareas: [health]", "# Why\n\n# Targets\n\n- [ ] Run 10 km\n\n# Notes\n\nSee [the shed](../projects/garden-shed.md).\n");
  put(root, "goals/build-skills.md", "type: Goal\ntitle: Build skills\nstatus: active\nareas: [work, craft]", "# Why\n\n# Targets\n\n# Notes\n");
  put(root, "goals/rest-more.md", "type: Goal\ntitle: Rest more\nstatus: active\nareas: [health]", "# Why\n\n# Targets\n\n# Notes\n");
  appendFileSync(join(root, SHED), "\nGoal: [Build skills](../goals/build-skills.md)\n");
  return root;
}

async function api(t: TestContext) {
  const a = await startApi({}, linkedBrain());
  t.after(() => a.close());
  return a;
}

test("a note's goals are the goals it links to and the goals that link to it, by title", async (t) => {
  const a = await api(t);
  const { status, data } = await a.call("GET", `/api/note-goals?path=${SHED}`);
  assert.equal(status, 200);
  assert.deepEqual(data.goals, [
    { path: "goals/build-skills.md", title: "Build skills", areas: ["work", "craft"] },
    { path: "goals/run-far.md", title: "Run far", areas: ["health"] },
  ]);
});

test("a note with no goal links gets an empty list", async (t) => {
  const a = await api(t);
  const { data } = await a.call("GET", "/api/note-goals?path=people/alex-sample.md");
  assert.deepEqual(data.goals, []);
});

test("a missing note is 404 and a missing path is 400", async (t) => {
  const a = await api(t);
  const missing = await a.call("GET", "/api/note-goals?path=projects/nothing-here.md");
  const blank = await a.call("GET", "/api/note-goals");
  assert.deepEqual([missing.status, blank.status], [404, 400]);
});
