import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { good, helperOn, MODEL } from "./helper-fake.ts";
import { listJobs } from "../src/helper/store.ts";
import { readNote } from "../src/core/files.ts";
import { setLensPrivacy } from "../src/intake/lenses.ts";
import { readLog } from "../src/core/log.ts";
import { today } from "../src/core/notes.ts";
import { TOOLS } from "../src/interface/mcp/tools.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import type { Job } from "../src/interface/api-types-jobs.ts";
import type { Api } from "./api-helpers.ts";
import { ALEX, askAbout, helperApi, LINE, lineWith, QUESTION, read, runJobs, saveAnswer, type Setup, SHED, SUMMARY } from "./groups-helpers.ts";

const LENS = "me/now.md";
const OTHER = "What does a busy week look like?";
const ENTRY = "Bought cedar boards for the garden shed today. Alex Sample dropped off the permit forms.";
const BITS = [
  { kind: "fact", text: "Cedar boards bought", into: SHED, check: false, from: "Bought cedar boards for the garden shed today." },
  { kind: "todo", text: "Thank Alex for the forms", into: ALEX, check: true, from: "Alex Sample dropped off the permit forms." },
];

async function readyGroup(t: { after: (fn: () => void) => void }): Promise<Setup> {
  const setup = await helperApi(t);
  askAbout(setup.api.root, "now", "full");
  await saveAnswer(setup.api);
  setup.fake.replies.push(good(SUMMARY));
  await runJobs(setup.api.root);
  return setup;
}

function seedJob(root: string, job: Partial<Job>): Job {
  const full: Job = { id: "a1b2c3d4", kind: "intake_summary", note: LENS, state: "waiting", tries: 0, made: "2026-11-23T09:00:00", answer: "0123456789ab", ...job };
  mkdirSync(join(root, ".brain", "jobs"), { recursive: true });
  writeFileSync(join(root, ".brain", "jobs", `${full.id}.json`), JSON.stringify(full));
  return full;
}

const groupsOf = (api: Api, query = "") => api.call("GET", `/api/groups${query}`);
const keep = (api: Api, body: unknown, auth?: string) => api.call("POST", "/api/groups/keep", body, auth);
const firstGroup = async (api: Api) => (await groupsOf(api)).data.groups[0];
const saveJournal = (api: Api) => api.call("POST", "/api/journal", { date: "2026-11-23", text: ENTRY, created_at: "2026-11-23T08:15:00" });

test("with the helper off, the group list is empty and says so", async (t) => {
  const { api } = await helperApi(t, false);
  assert.deepEqual((await groupsOf(api)).data, { helper: "off", groups: [] });
});

test("with the helper off, queue says so and queues nothing", async (t) => {
  const { api } = await helperApi(t, false);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  const queued = await api.call("POST", "/api/groups/queue", {});
  assert.deepEqual([queued.data, existsSync(join(api.root, ".brain", "jobs"))], [{ helper: "off", queued: 0 }, false]);
});

test("the list shows a ready group with its question, answer line and items, each with an id that stays the same", async (t) => {
  const { api } = await readyGroup(t);
  const [first, again] = [await groupsOf(api), await groupsOf(api)];
  const group = first.data.groups[0];
  const ids = group.items.map((i: { id: string }) => i.id);
  assert.deepEqual(
    [first.data.groups.length, group.kind, group.state, group.by, group.source, group.items.map((i: { kind: string }) => i.kind), new Set(ids).size, again.data.groups[0].items.map((i: { id: string }) => i.id)],
    [1, "intake_summary", "ready", MODEL, { note: LENS, title: "Now", lens: "now", line: LINE, question: QUESTION }, ["todo", "fact", "note", "goal_idea"], 4, ids],
  );
});

test("a group still waiting shows as waiting and a failed one shows its reason", async (t) => {
  const { api } = await helperApi(t);
  seedJob(api.root, {});
  seedJob(api.root, { id: "b1b2c3d4", made: "2026-11-23T09:05:00", state: "failed", reason: "The helper took too long to answer." });
  const groups = (await groupsOf(api)).data.groups.map((g: { state: string; reason?: string; items?: unknown }) => [g.state, g.reason, g.items]);
  assert.deepEqual(groups, [["failed", "The helper took too long to answer.", undefined], ["waiting", undefined, undefined]]);
});

test("keep files only the kept items in one change with one undo id, and the group leaves the list", async (t) => {
  const { api } = await readyGroup(t);
  const group = await firstGroup(api);
  const todo = group.items.find((i: { kind: string }) => i.kind === "todo");
  const kept = await keep(api, { id: group.id, keep: [todo.id] });
  assert.deepEqual(
    [kept.data.kept, kept.data.goal_ideas, kept.data.undo_id, readLog(api.root, 1)[0].id, !!lineWith(api.root, SHED, "lumber on Friday · someday"), lineWith(api.root, ALEX, "permit"), (await groupsOf(api)).data.groups],
    [1, [], readLog(api.root, 1)[0].id, kept.data.undo_id, true, undefined, []],
  );
});

test("keep with no items closes the group and writes nothing", async (t) => {
  const { api } = await readyGroup(t);
  const group = await firstGroup(api);
  const entries = readLog(api.root).length;
  const kept = await keep(api, { id: group.id, keep: [] });
  assert.deepEqual([kept.status, kept.data.kept, readLog(api.root).length, (await groupsOf(api)).data.groups], [200, 0, entries, []]);
});

const BAD_KEEPS = [
  { name: "an item id not in the group is 400", body: (id: string) => ({ id, keep: ["ffffffff"] }), status: 400, error: "No item ffffffff in this group." },
  { name: "a keep with no list is 400", body: (id: string) => ({ id }), status: 400, error: 'Missing "keep".' },
  { name: "a group id that does not exist is 404", body: () => ({ id: "0f0f0f0f", keep: [] }), status: 404, error: "No group 0f0f0f0f." },
  { name: "a keep from an older read of the group is 409", body: (id: string) => ({ id, keep: [], run: 0 }), status: 409, error: "The helper read this again since you opened it. Look again." },
];

for (const c of BAD_KEEPS) {
  test(`keep: ${c.name}`, async (t) => {
    const { api } = await readyGroup(t);
    const group = await firstGroup(api);
    const r = await keep(api, c.body(group.id));
    assert.deepEqual([r.status, r.data.error], [c.status, c.error]);
  });
}

test("keep twice on one group is 409 the second time", async (t) => {
  const { api } = await readyGroup(t);
  const group = await firstGroup(api);
  await keep(api, { id: group.id, keep: [] });
  const again = await keep(api, { id: group.id, keep: [] });
  assert.deepEqual([again.status, again.data.error], [409, "This group is done already."]);
});

test("keep files a fact into the lens it came from, and refuses a lens set to skip", async (t) => {
  const { api } = await helperApi(t);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  const item = { id: "c0ffee01", kind: "fact" as const, text: "Feels calm on Sundays", into: LENS, check: false, from: "calm" };
  const job = seedJob(api.root, { state: "done", tries: 1, by: MODEL, items: [item] });
  const r = await keep(api, { id: job.id, keep: [item.id] });
  assert.deepEqual([r.status, r.data.error, !!lineWith(api.root, LENS, "Feels calm on Sundays")], [200, undefined, true]);
  askAbout(api.root, "day", "full");
  const hidden = { ...item, id: "c0ffee02", into: "me/day.md" };
  const other = seedJob(api.root, { id: "a1b2c3d5", state: "done", tries: 1, by: MODEL, items: [hidden] });
  setLensPrivacy(api.root, "day", "skip");
  const refused = await keep(api, { id: other.id, keep: [hidden.id] });
  assert.deepEqual([refused.status, refused.data.error], [400, "A helper never files into me/day.md. Nothing was filed."]);
});

test("keep refuses an item aimed at me/ and leaves the group open", async (t) => {
  const { api } = await helperApi(t);
  const item = { id: "c0ffee00", kind: "fact" as const, text: "Feels calm on Sundays", into: LENS, check: false, from: "calm" };
  const job = seedJob(api.root, { state: "done", tries: 1, by: MODEL, items: [item] });
  const r = await keep(api, { id: job.id, keep: [item.id] });
  assert.deepEqual([r.status, r.data.error, (await groupsOf(api)).data.groups.map((g: { id: string }) => g.id)], [400, `A helper never files into ${LENS}. Nothing was filed.`, [job.id]]);
});

test("keep on a group that is still waiting is 409", async (t) => {
  const { api } = await helperApi(t);
  const job = seedJob(api.root, {});
  const r = await keep(api, { id: job.id, keep: [] });
  assert.deepEqual([r.status, r.data.error], [409, "This group is not ready yet."]);
});

test("an agent can neither keep a group nor queue groups", async (t) => {
  const { api } = await readyGroup(t);
  const agent = issueAgentToken(api.agentFile);
  const group = await firstGroup(api);
  const [kept, queued] = [await keep(api, { id: group.id, keep: [] }, agent), await api.call("POST", "/api/groups/queue", {}, agent)];
  assert.deepEqual([kept.status, queued.status], [403, 403]);
});

test("queue makes one job for each saved answer that has none, and never a second", async (t) => {
  const { api, fake } = await helperApi(t, false);
  askAbout(api.root, "now", "full");
  askAbout(api.root, "now", "full", OTHER);
  await saveAnswer(api);
  await saveAnswer(api, OTHER, "Work is busy.");
  helperOn(fake.url);
  const [first, second] = [await api.call("POST", "/api/groups/queue", {}), await api.call("POST", "/api/groups/queue", {})];
  assert.deepEqual([first.data, second.data, listJobs(api.root).map((j) => j.kind)], [{ helper: "on", queued: 2 }, { helper: "on", queued: 0 }, ["intake_summary", "intake_summary"]]);
});

test("with the helper on, a journal save queues a split that stores its plan and writes nothing", async (t) => {
  const { api, fake } = await helperApi(t);
  const shed = read(api.root, SHED);
  const saved = await saveJournal(api);
  fake.replies.push(good({ care: false, items: BITS }));
  await runJobs(api.root);
  const group = (await groupsOf(api, "?kind=split")).data.groups[0];
  assert.deepEqual(
    [saved.data.job, group.state, group.source, group.items.map((i: { kind: string; into: string }) => [i.kind, i.into]), readNote(api.root, saved.data.path).meta.sorted, read(api.root, SHED)],
    [group.id, "ready", { note: saved.data.path, title: saved.data.title }, [["fact", SHED], ["todo", ALEX]], false, shed],
  );
});

test("keeping a journal split files the kept bits with a link back and marks the journal sorted, its words unchanged", async (t) => {
  const { api, fake } = await helperApi(t);
  const saved = await saveJournal(api);
  const body = readNote(api.root, saved.data.path).body;
  fake.replies.push(good({ care: false, items: BITS }));
  await runJobs(api.root);
  const group = await firstGroup(api);
  await keep(api, { id: group.id, keep: group.items.map((i: { id: string }) => i.id) });
  const back = `from [${saved.data.title}](../${saved.data.path})`;
  assert.deepEqual(
    [lineWith(api.root, SHED, "Cedar boards bought")?.endsWith(`by ${MODEL} · ${back}`), lineWith(api.root, ALEX, "Thank Alex")?.includes("check"), readNote(api.root, saved.data.path).meta.sorted, readNote(api.root, saved.data.path).body],
    [true, true, today(), body],
  );
});

test("MCP lists none of the group routes", () => {
  assert.deepEqual(TOOLS.map((tool) => tool.def.name).filter((n) => ["groups", "keep_group", "queue_groups"].includes(n)), []);
});
