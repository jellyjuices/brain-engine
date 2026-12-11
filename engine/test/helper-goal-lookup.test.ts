import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { fakeHelper, good, helperOn } from "./helper-fake.ts";
import { makeBrain } from "./fixture.ts";
import { apiBrain } from "./api-helpers.ts";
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
import { siftItems } from "../src/helper/repeats.ts";
import { idleJobs, startJobs } from "../src/helper/worker.ts";
import { listJobs } from "../src/helper/store.ts";
import type { GroupItem } from "../src/interface/api-types-jobs.ts";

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

const item = (
  kind: GroupItem["kind"],
  text: string,
  extra: Partial<GroupItem> = {},
): GroupItem => ({ id: text, kind, text, into: SHED, check: false, from: text, ...extra });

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

test("a to-do a goal target says already is left out, and one open elsewhere is marked as a repeat", () => {
  const stored = (path: string) => (path === CABIN ? ["Get a cabin permit"] : []);
  const brain = { todos: ["Get a cabin permit", "Call the land agent"], goals: [] };
  const { items, dropped } = siftItems(
    [
      item("todo", "get the cabin permit", { toward: CABIN }),
      item("todo", "Call the land agent"),
      item("todo", "Buy an axe"),
    ],
    stored,
    [],
    brain,
  );
  assert.deepEqual(
    [items.map((i) => [i.text, i.repeat]), dropped],
    [
      [
        ["Call the land agent", "Call the land agent"],
        ["Buy an axe", undefined],
      ],
      1,
    ],
  );
});

test("a goal idea the brain has as a goal is left out, and a near one is marked as a repeat", () => {
  const brain = { todos: [], goals: ["Build a cabin", "Run a marathon"] };
  const ideas = [
    item("goal_idea", "Build a cabin", { into: undefined }),
    item("goal_idea", "Run a full marathon", { into: undefined }),
    item("goal_idea", "Learn French", { into: undefined }),
  ];
  const { items, dropped } = siftItems(ideas, () => [], [], brain);
  assert.deepEqual(
    [items.map((i) => [i.text, i.repeat]), dropped],
    [
      [
        ["Run a full marathon", "Run a marathon"],
        ["Learn French", undefined],
      ],
      1,
    ],
  );
});

test("old behaviour: with no brain lists, a to-do in another subject is kept with no repeat", () => {
  const { items, dropped } = siftItems([item("todo", "Call the land agent")], () => [], []);
  assert.deepEqual([items.map((i) => i.repeat), dropped], [[undefined], 0]);
});

async function splitWith(t: { after: (fn: () => void) => void }, toward: string) {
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
      items: [
        {
          kind: "todo",
          text: "Buy cedar for the cabin walls",
          into: SHED,
          toward,
          check: false,
          from: "Buy cedar for the cabin walls.",
        },
      ],
      care: false,
    }),
  );
  startJobs(root);
  await idleJobs(root);
  return {
    job: listJobs(root)[0],
    user: fake.seen.filter((s) => s.path === "/v1/chat/completions")[0].body.messages[1]
      .content as string,
  };
}

test("split lists the goals and keeps a to-do's goal when it is on the list", async (t) => {
  const { job, user } = await splitWith(t, CABIN);
  assert.ok(
    user.includes(
      `<goals>\n${CABIN} | Build a cabin | targets: Pick the cabin land; Get a cabin permit`,
    ),
  );
  assert.deepEqual(
    job.items?.map((i) => [i.text, i.toward, i.goal]),
    [["Buy cedar for the cabin walls", CABIN, "Build a cabin"]],
  );
});

test("split drops a to-do's goal that is not on the list, and keeps the to-do", async (t) => {
  const { job } = await splitWith(t, "goals/made-up.md");
  assert.deepEqual(
    job.items?.map((i) => [i.text, i.toward]),
    [["Buy cedar for the cabin walls", undefined]],
  );
});
