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

test("a summary keeps a to-do's goal when it is on the list and an open question, and keeping files them in the subject", async (t) => {
  const { api, fake } = await helperApi(t);
  goal(api.root, CABIN, "Build a cabin", "active");
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  const offList = { ...BOARDS, text: "Order nails", toward: MARATHON };
  fake.replies.push(good({ ...EMPTY, todos: [{ ...BOARDS, toward: CABIN }, offList], questions: [OPEN] }));
  await runJobs(api.root);
  const [job] = listJobs(api.root);
  assert.deepEqual(
    job.items?.map((i) => [i.kind, i.subject, i.toward, i.goal]),
    [
      ["todo", "Garden shed", CABIN, "Build a cabin"],
      ["todo", "Garden shed", undefined, undefined],
      ["question", "Garden shed", undefined, undefined],
    ],
  );
  keepItems(api.root, job, job.items!.map((i) => i.id));
  assert.deepEqual(
    [lineWith(api.root, SHED, "toward"), dayless(lineWith(api.root, SHED, "workbench"))],
    [`- [ ] Order lumber on Friday · toward [Build a cabin](../goals/build-a-cabin.md) · ${BY}`, `- DAY · open · Should the shed hold a workbench? · ${BY}`],
  );
});
