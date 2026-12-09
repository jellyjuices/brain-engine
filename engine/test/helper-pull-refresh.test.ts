import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fakeHelper, good, helperOn } from "./helper-fake.ts";
import { FIGMA_TOKEN, fakeMcp, type McpMode, setOutside } from "./pull-fake.ts";
import { apiBrain } from "./api-helpers.ts";
import { idleJobs, retryJob, startJobs } from "../src/helper/worker.ts";
import { jobsForLinks } from "../src/helper/queue.ts";
import { listJobs, saveJob } from "../src/helper/store.ts";
import { readLog, undoLast } from "../src/core/log.ts";
import { parse } from "../src/core/notes.ts";

const SHED = "projects/garden-shed.md";
const LINK = "https://www.figma.com/design/AbC123xyz/Checkout?node-id=12-34";
const LINE = `Check the [Checkout flow](${LINK}) before Friday`;
const FIRST = { title: "Checkout", summary: ["Two steps: cart, then pay."] };
const SECOND = { title: "Checkout", summary: ["Three steps: cart, address, then pay."] };

const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");
const pullJobs = (root: string) => listJobs(root).filter((j) => j.kind === "pull");
const splitJobs = (root: string) => listJobs(root).filter((j) => j.kind === "split");
const resources = (root: string) => readdirSync(join(root, "resources")).filter((f) => f.startsWith("figma-"));

async function pulled(t: { after: (fn: () => void) => void }, mode: McpMode = "json") {
  const helper = await fakeHelper();
  const mcp = await fakeMcp();
  t.after(() => (helper.close(), mcp.close()));
  helperOn(helper.url);
  mcp.text = "Frame Checkout flow. Step 1 cart. Step 2 pay.";
  mcp.mode = mode;
  setOutside({ FIGMA_TOKEN, FIGMA_MCP_URL: mcp.url });
  helper.replies.push(good(FIRST));
  const root = apiBrain();
  jobsForLinks(root, SHED, LINE);
  startJobs(root);
  await idleJobs(root);
  return { root, helper, mcp };
}

const refresh = async (root: string) => {
  retryJob(root, pullJobs(root)[0].id);
  await idleJobs(root);
};

test("a refreshed pull rewrites the same stack note with the new summary, in one logged write", async (t) => {
  const { root, helper } = await pulled(t);
  const path = pullJobs(root)[0].result!.paths[0];
  const before = read(root, path);
  helper.replies.push(good(SECOND));

  await refresh(root);

  const after = read(root, path);
  assert.deepEqual([resources(root), pullJobs(root)[0].state, pullJobs(root)[0].result!.paths], [["figma-checkout-flow.md"], "done", [path]]);
  assert.match(after, /# Summary\n\n- Three steps: cart, address, then pay\.\n$/);
  assert.doesNotMatch(after, /Two steps/);
  assert.match(after, /\nFrom \[Garden shed\]/);
  assert.deepEqual(parse(after).meta.asks, ["split"]);
  assert.match(readLog(root, 1)[0].msg, new RegExp(`read figma link again into ${path}`));
  undoLast(root, readLog(root, 1)[0].id);
  assert.equal(read(root, path), before);
});

test("a refreshed pull queues no second split job while one waits, works or is done", async (t) => {
  const { root, helper } = await pulled(t);
  const splits = splitJobs(root);
  helper.replies.push(good(SECOND));

  await refresh(root);

  assert.deepEqual([splits.length, splitJobs(root)], [1, splits]);
});

test("a refreshed pull does not queue a split job again after the first one is done", async (t) => {
  const { root, helper } = await pulled(t);
  const [split] = splitJobs(root);
  saveJob(root, { ...split, state: "done", finished: "2026-12-09T10:00:00" });
  helper.replies.push(good(SECOND));

  await refresh(root);

  assert.deepEqual(splitJobs(root).map((j) => [j.id, j.state]), [[split.id, "done"]]);
});

test("a retried pull that failed before any note was made makes the note and queues one split job", async (t) => {
  const { root, helper, mcp } = await pulled(t, "refuse");
  assert.deepEqual([pullJobs(root)[0].state, resources(root)], ["failed", []]);
  mcp.mode = "json";
  helper.replies.push(good(FIRST));

  await refresh(root);

  assert.deepEqual([pullJobs(root)[0].state, resources(root), splitJobs(root).length], ["done", ["figma-checkout-flow.md"], 1]);
});

test("a pull of a link already read, not from a refresh, still stops and calls nothing", async (t) => {
  const { root, mcp } = await pulled(t);
  const path = pullJobs(root)[0].result!.paths[0];
  const before = [read(root, path), mcp.seen.length, readLog(root, 1)[0].id];
  const first = pullJobs(root)[0];

  saveJob(root, { id: "aaaa0001", kind: "pull", note: SHED, state: "waiting", tries: 0, made: "2026-12-09T10:00:00", url: LINK, line: LINE });
  startJobs(root);
  await idleJobs(root);

  const next = pullJobs(root).find((j) => j.id !== first.id)!;
  assert.deepEqual([next.state, next.result?.paths, read(root, path), mcp.seen.length, readLog(root, 1)[0].id], ["done", [], ...before]);
});
