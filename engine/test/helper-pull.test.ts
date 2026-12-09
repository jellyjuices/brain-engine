import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fakeHelper, good, HOLD, helperOff, helperOn } from "./helper-fake.ts";
import { FIGMA_TOKEN, type FakeMcp, fakeMcp, type McpMode, setOutside } from "./pull-fake.ts";
import { apiBrain, apiFor } from "./api-helpers.ts";
import { idleJobs, startJobs, stopJob } from "../src/helper/worker.ts";
import { jobsForLinks } from "../src/helper/queue.ts";
import { listJobs } from "../src/helper/store.ts";
import { readLink } from "../src/helper/pull-mcp.ts";
import { reachFor } from "../src/helper/pull-tools.ts";
import { parse } from "../src/core/notes.ts";
import { toSort, toSortCount, type InboxFacts } from "../shared/inbox/index.ts";
import type { Job } from "../src/interface/api-types-jobs.ts";

const SHED = "projects/garden-shed.md";
const LINK = "https://www.figma.com/design/AbC123xyz/Checkout?node-id=12-34";
const LINE = `Check the [Checkout flow](${LINK}) before Friday`;
const PAGE = "Frame Checkout flow. Step 1 cart. Step 2 pay. Note from Sam: the pay button moves to the top.";
const SAID = { title: "Checkout", summary: ["Two steps: cart, then pay.", "Sam moves the pay button to the top."] };

interface Pulled {
  root: string;
  mcp: FakeMcp;
  job: Job;
}

const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");
const pullJobs = (root: string) => listJobs(root).filter((j) => j.kind === "pull");
const resources = (root: string) => readdirSync(join(root, "resources")).filter((f) => f.startsWith("figma-"));

async function servers(t: { after: (fn: () => void) => void }, mode: McpMode = "json", token: string | undefined = FIGMA_TOKEN) {
  const helper = await fakeHelper();
  const mcp = await fakeMcp();
  t.after(() => (helper.close(), mcp.close()));
  helperOn(helper.url);
  helper.replies.push(good(SAID));
  mcp.text = PAGE;
  mcp.mode = mode;
  setOutside({ ...(token && { FIGMA_TOKEN: token }), FIGMA_MCP_URL: mcp.url });
  return mcp;
}

async function pull(t: { after: (fn: () => void) => void }, mode: McpMode = "json", token?: string): Promise<Pulled> {
  const mcp = await servers(t, mode, token);
  const root = apiBrain();
  jobsForLinks(root, SHED, LINE);
  startJobs(root);
  await idleJobs(root);
  return { root, mcp, job: pullJobs(root)[0] };
}

test("an add with a known link queues one pull job, and the same link added again queues none", async (t) => {
  await servers(t);
  const api = await apiFor(t);
  const add = (id: string) => api.call("POST", "/api/add", { client_id: id, text: `today: ${LINE}`, about: [SHED] });

  await add("6f1c2a9e-0d3b-4c1e-9a77-2b4d8f0e1a01");
  await add("6f1c2a9e-0d3b-4c1e-9a77-2b4d8f0e1a02");
  await idleJobs(api.root);

  assert.deepEqual(pullJobs(api.root).map((j) => j.url), [LINK]);
});

test("with the helper off, a link queues no pull job", async () => {
  helperOff();
  const root = apiBrain();

  const ids = jobsForLinks(root, SHED, LINE);

  assert.deepEqual([ids, pullJobs(root)], [[], []]);
});

test("a link with no token is marked Not read, calls no outside tool and writes nothing", async (t) => {
  const { root, mcp, job } = await pull(t, "json", "");

  assert.deepEqual([job.state, job.reason, mcp.seen.length, resources(root)], ["done", "Not read", 0, []]);
});

test("a good read writes one resource with the link, the tag, the summary and the line it came from", async (t) => {
  const { root, job } = await pull(t);

  const text = read(root, job.result!.paths[0]);

  assert.equal(job.state, "done");
  assert.deepEqual(resources(root), ["figma-checkout-flow.md"]);
  assert.match(text, /\n\[Figma: Checkout flow\]\(https:\/\/www\.figma\.com\/design\/AbC123xyz\/Checkout\?node-id=12-34\) #figma\n/);
  assert.match(text, /\nFrom \[Garden shed\]\(\.\.\/projects\/garden-shed\.md\): Check the \[Checkout flow\]/);
  assert.match(text, /# Summary\n\n- Two steps: cart, then pay\.\n- Sam moves the pay button to the top\.\n/);
});

test("a read makes one read-only tool call for the link, with the token", async (t) => {
  const { mcp } = await pull(t);

  const calls = mcp.seen.map((s) => [s.method, s.params?.name, s.params?.arguments, s.auth]);

  assert.deepEqual(calls.at(-1), ["tools/call", "get_metadata", { fileKey: "AbC123xyz", nodeId: "12:34" }, `Bearer ${FIGMA_TOKEN}`]);
  assert.deepEqual(mcp.seen.map((s) => s.method), ["initialize", "notifications/initialized", "tools/call"]);
});

test("the token never shows in the note, the change log or the job", async (t) => {
  const { root, job } = await pull(t);

  const jobFiles = readdirSync(join(root, ".brain/jobs")).map((f) => read(root, `.brain/jobs/${f}`));
  const written = [read(root, job.result!.paths[0]), read(root, ".log.jsonl"), ...jobFiles];

  assert.deepEqual(written.filter((w) => w.includes(FIGMA_TOKEN)), []);
});

test("a token the tool does not take fails in plain words and writes nothing", async (t) => {
  const { root, job } = await pull(t, "refuse");

  assert.deepEqual([job.state, job.reason, resources(root)], ["failed", "Figma did not take the token.", []]);
});

test("a read that takes too long fails in plain words", async (t) => {
  await servers(t, "hold");

  const reading = readLink(reachFor("figma", LINK)!, undefined, 100);

  await assert.rejects(reading, { message: "Figma took too long to answer." });
});

test("a stream reply is read, and the tool call carries the session", async (t) => {
  const mcp = await servers(t, "stream");

  const page = await readLink(reachFor("figma", LINK)!);

  assert.deepEqual([page, mcp.seen.at(-1)?.session], [PAGE, "s-1"]);
});

test("the same link read again writes no second resource", async (t) => {
  const { root } = await pull(t);

  jobsForLinks(root, "people/alex-sample.md", `See ${LINK}`);
  await idleJobs(root);

  assert.deepEqual([resources(root), pullJobs(root).length, existsSync(join(root, "resources/figma-checkout-flow-2.md"))], [["figma-checkout-flow.md"], 1, false]);
});

const splitJobs = (root: string) => listJobs(root).filter((j) => j.kind === "split");
const metaOf = (root: string, path: string) => parse(read(root, path)).meta;

test("a good read marks the resource as waiting to be split and queues one split job for it", async (t) => {
  const { root, job } = await pull(t);

  const path = job.result!.paths[0];

  assert.deepEqual([metaOf(root, path).asks, splitJobs(root).map((j) => j.note)], [["split"], [path]]);
});

test("a Not read pull queues no split job", async (t) => {
  const { root, job } = await pull(t, "json", "");

  assert.deepEqual([job.reason, splitJobs(root)], ["Not read", []]);
});

test("a failed pull queues no split job", async (t) => {
  const { root, job } = await pull(t, "refuse");

  assert.deepEqual([job.state, splitJobs(root)], ["failed", []]);
});

test("the same link read again queues no second split job", async (t) => {
  const { root } = await pull(t);

  jobsForLinks(root, "people/alex-sample.md", `See ${LINK}`);
  await idleJobs(root);

  assert.equal(splitJobs(root).length, 1);
});

test("the inbox counts the read resource as one resource split row", async (t) => {
  const { root, job } = await pull(t);
  const path = job.result!.paths[0];
  const notes: InboxFacts[] = [{ path, type: "Note", asks: metaOf(root, path).asks }];

  const sort = toSort(notes, (n) => n, { groups: [], helperOn: true });

  assert.deepEqual([sort.resourceSplits.map((r) => r.note.path), toSortCount(sort)], [[path], 1]);
});

const journalAdd = (id: string, text: string) => ({ client_id: id, text, kind: "journal" });

test("a journal add with a known link queues one pull job with the journal note and the line", async (t) => {
  await servers(t);
  const api = await apiFor(t);

  const { data } = await api.call("POST", "/api/add", journalAdd("7a2d1c0e-5b3f-4e8a-8c11-9d0e4f6a2b01", LINE));
  await idleJobs(api.root);

  assert.deepEqual(pullJobs(api.root).map((j) => [j.url, j.note, j.line]), [[LINK, data.path, LINE]]);
});

test("a journal entry saved from the app with a known link queues one pull job", async (t) => {
  await servers(t);
  const api = await apiFor(t);

  const { data } = await api.call("POST", "/api/journal", { date: "2026-12-09", text: LINE, created_at: "2026-12-09T08:15:00" });
  await idleJobs(api.root);

  assert.deepEqual(pullJobs(api.root).map((j) => [j.url, j.note]), [[LINK, data.path]]);
});

test("a journal add of a link that already has a pull job queues no second pull job", async (t) => {
  await servers(t);
  const api = await apiFor(t);
  jobsForLinks(api.root, SHED, LINE);

  await api.call("POST", "/api/add", journalAdd("7a2d1c0e-5b3f-4e8a-8c11-9d0e4f6a2b02", `Back to ${LINK} again`));
  await idleJobs(api.root);

  assert.deepEqual(pullJobs(api.root).map((j) => j.note), [SHED]);
});

test("a journal add with no link queues no pull job and still queues its own split job", async (t) => {
  await servers(t);
  const api = await apiFor(t);

  const { data } = await api.call("POST", "/api/add", journalAdd("7a2d1c0e-5b3f-4e8a-8c11-9d0e4f6a2b03", "Walked the dog and thought about the garden shed."));

  assert.deepEqual([pullJobs(api.root), splitJobs(api.root).map((j) => j.note)], [[], [data.path]]);
});

test("a pull stopped before its write leaves no split job behind", async (t) => {
  const helper = await fakeHelper();
  const mcp = await fakeMcp();
  t.after(() => (helper.close(), mcp.close()));
  helperOn(helper.url);
  helper.replies.push(HOLD);
  mcp.text = PAGE;
  setOutside({ FIGMA_TOKEN, FIGMA_MCP_URL: mcp.url });
  const root = apiBrain();
  jobsForLinks(root, SHED, LINE);
  startJobs(root);
  await helper.held;

  stopJob(root, pullJobs(root)[0]);
  await idleJobs(root);

  assert.deepEqual([pullJobs(root)[0].reason, splitJobs(root), resources(root)], ["Stopped.", [], []]);
});
