import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fakeHelper, good, helperOn } from "./helper-fake.ts";
import { makeBrain } from "./fixture.ts";
import { apiBrain, apiFor } from "./api-helpers.ts";
import {
  askAbout,
  EMPTY,
  helperApi,
  runJobs,
  saveAnswer,
  SHED,
  userPrompt,
} from "./groups-helpers.ts";
import { findEntries } from "../src/core/search.ts";
import { loadAll } from "../src/core/files.ts";
import { goalsFor } from "../src/helper/goal-lookup.ts";
import { idleJobs, startJobs } from "../src/helper/worker.ts";
import { listJobs } from "../src/helper/store.ts";
import { keepItems, type Moves } from "../src/helper/keep.ts";

const CABIN = "goals/build-a-cabin.md";
const MARATHON = "goals/run-a-marathon.md";
const NOTE = "resources/cabin-plan.md";
const FROM = "One day I want to build a cabin.";

function goal(root: string, path: string, title: string, targets: string[]): void {
  writeFileSync(
    join(root, path),
    `---\ntype: Goal\ntitle: ${title}\nstatus: active\n---\n\n# Why\n\nIt matters.\n\n# Targets\n\n${targets.join("\n")}\n`,
  );
}

function cabinBrain(root: string): void {
  goal(root, CABIN, "Build a cabin", [
    "- [ ] Pick the cabin land",
    "- [x] Draw the cabin plan",
    "- [ ] Get a cabin permit",
  ]);
  goal(root, MARATHON, "Run a marathon", ["- [ ] Run 10 km without stopping"]);
}

test("find gives a goal and its targets, so Sort and agents can reach them", () => {
  const root = makeBrain();
  cabinBrain(root);
  const hits = (q: string) =>
    findEntries(root, q).hits.map((h) => [h.entry.kind, h.entry.subject, h.entry.text]);
  assert.deepEqual(hits("marathon")[0], ["card", MARATHON, "Run a marathon"]);
  assert.deepEqual(hits("cabin permit")[0], ["todo", CABIN, "- [ ] Get a cabin permit"]);
});

test("Sort lists the goal the text finds first, with its open targets, and the other goals after it with none", async () => {
  const root = makeBrain();
  cabinBrain(root);
  const goals = await goalsFor(root, loadAll(root), "I want to find land for the cabin");
  assert.deepEqual(goals, [
    { path: CABIN, title: "Build a cabin", targets: ["Pick the cabin land", "Get a cabin permit"] },
    { path: MARATHON, title: "Run a marathon", targets: [] },
  ]);
});

function goalWith(root: string, path: string, title: string, meta: string, targets: string[]) {
  writeFileSync(
    join(root, path),
    `---\ntype: Goal\ntitle: ${title}\n${meta}\n---\n\n# Targets\n\n${targets.join("\n")}\n`,
  );
}

test("a found goal gives each open target with its open rows, and a target with none as its name", async () => {
  const root = makeBrain();
  goal(root, CABIN, "Build a cabin", [
    "- [ ] Cabin walls",
    "  - [x] 2 walls",
    "  - [ ] 3 walls",
    "  - [ ] 4 walls",
    "- [ ] Get a cabin permit",
  ]);
  const goals = await goalsFor(root, loadAll(root), "cabin walls");
  assert.deepEqual(goals[0].targets, [
    "Cabin walls: 3 walls",
    "Cabin walls: 4 walls",
    "Get a cabin permit",
  ]);
});

test("the targets of all goals together stay within the prompt limit", async () => {
  const root = makeBrain();
  const long = "cabin ".repeat(40);
  const targets = Array.from({ length: 5 }, (_, at) => `- [ ] ${at} ${long}`);
  Array.from({ length: 10 }, (_, at) =>
    goal(root, `goals/cabin-${at}.md`, `Cabin ${at}`, targets),
  );
  const words = (await goalsFor(root, loadAll(root), "cabin")).flatMap((g) => g.targets);
  assert.deepEqual(
    [Math.max(...words.map((w) => w.length)), words.join("").length],
    [80, 2000],
  );
});

async function splitToKeep(t: { after: (fn: () => void) => void }) {
  const { job, root } = await splitWith(t, CABIN);
  const id = job.items![0].id;
  const line = () => readFileSync(join(root, SHED), "utf8").split("\n").find((l) => l.includes("Buy cedar for the cabin walls"))!;
  const keep = (goals: Moves = {}) => keepItems(root, job, [id], {}, [], goals);
  return { root, job, id, line, keep };
}

test("a kept to-do with the goal taken off saves no link", async (t) => {
  const { id, line, keep } = await splitToKeep(t);
  keep({ [id]: "" });
  assert.doesNotMatch(line(), /toward/);
});

test("a kept to-do saves the other goal the owner picked, sent with the keep", async (t) => {
  const { root, job, id, line } = await splitToKeep(t);
  const api = await apiFor(t, root);
  const res = await api.call("POST", "/api/groups/keep", { id: job.id, keep: [id], into: {}, toward: { [id]: MARATHON } });
  assert.equal(res.status, 200);
  assert.match(line(), /· toward \[Run a marathon\]/);
});

test("a kept to-do saves no link for a goal paused since the helper's answer", async (t) => {
  const { root, line, keep } = await splitToKeep(t);
  goalWith(root, CABIN, "Build a cabin", "status: paused\nback: 2999-01-01", []);
  keep();
  assert.doesNotMatch(line(), /toward/);
});

test("a summary shows the model the found goal's targets in the goals list", async (t) => {
  const { api, fake } = await helperApi(t);
  cabinBrain(api.root);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  fake.replies.push(good(EMPTY));
  await runJobs(api.root);
  assert.equal(
    userPrompt(fake).split("\n\n<goals>\n")[1],
    `${CABIN} | Build a cabin | targets: Pick the cabin land; Get a cabin permit\n${MARATHON} | Run a marathon\n</goals>`,
  );
});

async function splitWith(t: { after: (fn: () => void) => void }, ...towards: string[]) {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  const root = apiBrain();
  cabinBrain(root);
  writeFileSync(
    join(root, NOTE),
    `---\ntype: Note\ntitle: Cabin plan\ndescription: A file.\nasks: [split]\n---\n\n${FROM}\nBuy cedar for the cabin walls.\n`,
  );
  fake.replies.push(
    good({
      items: towards.map((toward, at) => ({
        kind: "todo",
        text: at ? "Draw the cabin walls" : "Buy cedar for the cabin walls",
        into: SHED,
        toward,
        check: false,
        from: "Buy cedar for the cabin walls.",
      })),
      care: false,
    }),
  );
  startJobs(root);
  await idleJobs(root);
  return {
    root,
    job: listJobs(root)[0],
    user: fake.seen.filter((s) => s.path === "/v1/chat/completions")[0].body.messages[1]
      .content as string,
  };
}

test("split lists the goals, keeps a to-do's goal on the list, and drops a made-up one but keeps the to-do", async (t) => {
  const { job, user } = await splitWith(t, CABIN, "goals/made-up.md");
  assert.ok(
    user.includes(
      `<goals>\n${CABIN} | Build a cabin | targets: Pick the cabin land; Get a cabin permit`,
    ),
  );
  assert.deepEqual(
    job.items?.map((i) => [i.text, i.toward, i.goal]),
    [
      ["Buy cedar for the cabin walls", CABIN, "Build a cabin"],
      ["Draw the cabin walls", undefined, undefined],
    ],
  );
});
