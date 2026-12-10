import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { good, MODEL } from "./helper-fake.ts";
import { keepItems } from "../src/helper/keep.ts";
import { listJobs } from "../src/helper/store.ts";
import {
  askAbout,
  dayless,
  EMPTY,
  helperApi,
  lineWith,
  runJobs,
  saveAnswer,
  SHED,
  userPrompt,
} from "./groups-helpers.ts";

const CABIN = "goals/build-a-cabin.md";
const MARATHON = "goals/run-a-marathon.md";
const BY = `by ${MODEL}`;

function goal(root: string, path: string, title: string, status: string): void {
  writeFileSync(
    join(root, path),
    `---\ntype: Goal\ntitle: ${title}\nstatus: ${status}\nareas: [home]\n---\n\n# Targets\n`,
  );
}

const BOARDS = {
  text: "Order lumber on Friday",
  into: SHED,
  check: false,
  from: "I need to buy cedar boards on Friday.",
};
const OPEN = {
  text: "Should the shed hold a workbench?",
  into: SHED,
  check: false,
  from: "The garden shed is half built.",
};

test("a summary lists the open goals for the model and leaves out a done goal", async (t) => {
  const { api, fake } = await helperApi(t);
  goal(api.root, CABIN, "Build a cabin", "active");
  goal(api.root, MARATHON, "Run a marathon", "done");
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  fake.replies.push(good(EMPTY));
  await runJobs(api.root);
  assert.equal(userPrompt(fake).split("\n\n<goals>\n")[1], `${CABIN} | Build a cabin\n</goals>`);
});

test("a summary keeps a to-do's goal and an open question, each with what the app shows", async (t) => {
  const { api, fake } = await helperApi(t);
  goal(api.root, CABIN, "Build a cabin", "active");
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  fake.replies.push(good({ ...EMPTY, todos: [{ ...BOARDS, toward: CABIN }], questions: [OPEN] }));
  await runJobs(api.root);
  const [job] = listJobs(api.root);
  assert.deepEqual(
    job.items?.map((i) => [i.kind, i.subject, i.toward, i.goal]),
    [
      ["todo", "Garden shed", CABIN, "Build a cabin"],
      ["question", "Garden shed", undefined, undefined],
    ],
  );
});

test("keeping a to-do toward a goal and an open question files both in the subject", async (t) => {
  const { api, fake } = await helperApi(t);
  goal(api.root, CABIN, "Build a cabin", "active");
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  fake.replies.push(good({ ...EMPTY, todos: [{ ...BOARDS, toward: CABIN }], questions: [OPEN] }));
  await runJobs(api.root);
  const [job] = listJobs(api.root);
  keepItems(
    api.root,
    job,
    job.items!.map((i) => i.id),
  );
  assert.deepEqual(
    [lineWith(api.root, SHED, "toward"), dayless(lineWith(api.root, SHED, "workbench"))],
    [
      `- [ ] Order lumber on Friday · toward [Build a cabin](../goals/build-a-cabin.md) · ${BY}`,
      `- DAY · open · Should the shed hold a workbench? · ${BY}`,
    ],
  );
});

test("a to-do whose goal is not on the list keeps its text and loses the goal", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  fake.replies.push(good({ ...EMPTY, todos: [{ ...BOARDS, toward: MARATHON }] }));
  await runJobs(api.root);
  const [job] = listJobs(api.root);
  assert.deepEqual(
    job.items?.map((i) => [i.text, i.toward]),
    [["Order lumber on Friday", undefined]],
  );
});
