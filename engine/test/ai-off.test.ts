import { beforeEach, test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { apiBrain, apiFor, type Api, TOKEN } from "./api-helpers.ts";
import { TEST_CONFIG } from "./fixture.ts";
import { fakeHelper, helperOff, helperOn } from "./helper-fake.ts";
import { fakeEmbedder, t9Brain } from "./t9-brain.ts";
import { doctorCommand } from "../src/core/doctor.ts";
import { embedPending, MODEL } from "../src/core/embed.ts";
import { readLog } from "../src/core/log.ts";
import { readPrivacy } from "../src/core/privacy.ts";
import { updateIndex, useEmbedder } from "../src/core/search.ts";
import { findModels } from "../src/helper/find-models.ts";
import { idleJobs, KINDS, startJobs } from "../src/helper/worker.ts";
import { listJobs } from "../src/helper/store.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import { LOCAL_COOKIE, localSecret } from "../src/interface/server-auth.ts";

const FILE = join(TEST_CONFIG, "privacy.json");
const SHED = "projects/garden-shed.md";
const NOTE = "resources/shed-plan.md";
const PLANNED = "---\ntype: Project\ntitle: Garden shed\ndescription: Build a small shed.\n---\n\n# To-dos\n\n- [ ] Buy cedar boards · check\n\n# Notes\n";
const NOTE_DONE = "---\ntype: Note\ntitle: Shed plan\ndescription: A file.\n---\n\nBuy cedar boards.\n";

beforeEach(() => {
  mkdirSync(TEST_CONFIG, { recursive: true });
  rmSync(FILE, { recursive: true, force: true });
  helperOff();
});

const setAi = async (api: Api, ai: boolean) => assert.equal((await api.call("PUT", "/api/privacy", { ai })).status, 200);

const FILES: [string, () => void, ReturnType<typeof readPrivacy>][] = [
  ["no file", () => {}, { ai: true, words: [] }],
  ["AI on with a word", () => writeFileSync(FILE, '{"ai":true,"words":["maple"]}'), { ai: true, words: ["maple"] }],
  ["bad JSON", () => writeFileSync(FILE, '{"ai":true,"words":["maple"'), { ai: false, words: [], broken: true }],
  ["null", () => writeFileSync(FILE, "null"), { ai: false, words: [], broken: true }],
  ["a wrong type for ai", () => writeFileSync(FILE, '{"ai":"yes","words":[]}'), { ai: false, words: [], broken: true }],
  ["a wrong type for words", () => writeFileSync(FILE, '{"ai":true,"words":"maple"}'), { ai: false, words: [], broken: true }],
  ["a file that cannot be read", () => mkdirSync(FILE), { ai: false, words: [], broken: true }],
];

for (const [name, write, want] of FILES) {
  test(`${name} reads as AI ${want.ai ? "on" : "off"}`, () => {
    write();
    assert.deepEqual(readPrivacy(), want);
  });
}

test("a save keeps the field that is not sent, also with two calls at once, in a file with mode 600", async (t) => {
  const api = await apiFor(t);
  const both = await Promise.all([api.call("PUT", "/api/privacy", { words: ["maple", "blue door"] }), api.call("PUT", "/api/privacy", { ai: false })]);
  assert.deepEqual(both.map((r) => r.status), [200, 200]);
  const want = { ai: false, words: ["maple", "blue door"] };
  assert.deepEqual((await api.call("GET", "/api/privacy")).data, want);
  assert.deepEqual((await api.call("PUT", "/api/privacy", { ai: true })).data, { ...want, ai: true });
  assert.deepEqual([JSON.parse(readFileSync(FILE, "utf8")), statSync(FILE).mode & 0o777, readLog(api.root)], [{ ...want, ai: true }, 0o600, []]);
});

const BAD_BODIES: [string, unknown][] = [
  ["nothing", {}],
  ["an unknown field", { ai: false, maple: true }],
  ["a wrong type for ai", { ai: "maple" }],
  ["a wrong type in words", { words: ["maple", 7] }],
  ["null for words", { words: null }],
];

for (const [name, body] of BAD_BODIES) {
  test(`a save with ${name} is 400, names no word and changes nothing`, async (t) => {
    const put = await (await apiFor(t)).call("PUT", "/api/privacy", body);
    assert.deepEqual([put.status, readPrivacy()], [400, { ai: true, words: [] }]);
    assert.doesNotMatch(JSON.stringify(put.data), /maple/);
  });
}

test("a broken file stays as it is until a save sends both fields", async (t) => {
  const api = await apiFor(t);
  writeFileSync(FILE, '{"words":["maple"');
  const part = await api.call("PUT", "/api/privacy", { ai: true });
  assert.deepEqual([part.status, readFileSync(FILE, "utf8")], [409, '{"words":["maple"']);
  assert.doesNotMatch(JSON.stringify(part.data), /maple/);
  assert.deepEqual((await api.call("PUT", "/api/privacy", { ai: true, words: [] })).data, { ai: true, words: [] });
});

test("the agent token never opens the privacy route", async (t) => {
  const api = await apiFor(t);
  const agent = issueAgentToken(api.agentFile);
  const calls = await Promise.all([api.call("GET", "/api/privacy", undefined, agent), api.call("PUT", "/api/privacy", { ai: false }, agent)]);
  assert.deepEqual([calls.map((r) => r.status), readPrivacy().ai], [[403, 403], true]);
});

test("with AI off, an agent can only add, and it comes back when AI is on", async (t) => {
  const api = await apiFor(t);
  const agent = issueAgentToken(api.agentFile);
  const ping = { jsonrpc: "2.0", id: 1, method: "ping" };
  const reads = () => Promise.all([api.call("POST", "/mcp", ping, agent), api.call("GET", "/api/find?q=cedar", undefined, agent), api.call("GET", "/api/add", undefined, agent)]);
  await setAi(api, false);
  const off = await reads();
  assert.deepEqual(off.map((r) => [r.status, r.data.error.message ?? r.data.error]), [[403, "AI is off"], [403, "AI is off"], [403, "AI is off"]]);
  const add = await api.call("POST", "/api/add", { client_id: "h1", text: "Oil the shed door" }, agent);
  const wrong = [await api.call("POST", "/mcp", ping, "made-up"), await api.call("GET", "/api/find?q=cedar", undefined, "made-up")];
  const owner = await api.call("GET", "/api/find?q=cedar");
  assert.deepEqual([add.status, wrong.map((r) => r.status), owner.status, owner.data.hits[0].path], [200, [401, 401], 200, SHED]);
  await setAi(api, true);
  assert.deepEqual((await reads()).map((r) => r.status), [200, 200, 405]);
});

async function apiWithSplit(t: TestContext): Promise<Api> {
  const helper = await fakeHelper();
  t.after(helper.close);
  helperOn(helper.url);
  const api = await apiFor(t, apiBrain());
  writeFileSync(join(api.root, NOTE), "---\ntype: Note\ntitle: Shed plan\ndescription: A file.\nasks: [split]\n---\n\nBuy cedar boards.\n");
  const real = KINDS.split;
  t.after(() => (KINDS.split = real));
  return api;
}

const PLAN = { msg: "split", files: [{ path: SHED, text: PLANNED }, { path: NOTE, text: NOTE_DONE }], counts: { todos: 1 } };
const shedText = (api: Api) => readFileSync(join(api.root, SHED), "utf8");
const jobRows = (api: Api) => listJobs(api.root).map((job) => [job.state, job.tries]);

test("AI off during a job writes nothing and the job waits, then it runs when AI is on again", async (t) => {
  const api = await apiWithSplit(t);
  const before = shedText(api);
  KINDS.split = (_root, _job, signal) => new Promise((done) => signal.addEventListener("abort", () => done(PLAN)));
  startJobs(api.root);
  await setAi(api, false);
  await idleJobs(api.root);
  assert.deepEqual([jobRows(api), shedText(api), readLog(api.root)], [[["waiting", 0]], before, []]);
  KINDS.split = async () => PLAN;
  await setAi(api, true);
  await idleJobs(api.root);
  assert.deepEqual([jobRows(api), shedText(api)], [[["done", 1]], PLANNED]);
});

test("a file that turns AI off by hand during a job also stops its result", async (t) => {
  const api = await apiWithSplit(t);
  const before = shedText(api);
  KINDS.split = async () => {
    writeFileSync(FILE, "not JSON");
    return PLAN;
  };
  startJobs(api.root);
  await idleJobs(api.root);
  assert.deepEqual([jobRows(api), shedText(api)], [[["waiting", 0]], before]);
});

test("with AI off, Ask says so and the helper gets no chat, but the models still show", async (t) => {
  const helper = await fakeHelper();
  t.after(helper.close);
  helperOn(helper.url);
  const api = await apiFor(t);
  const start = () => api.call("POST", "/api/ask/answer", { question: "What do I need for the shed?", lines: [] });
  const headers = { "Content-Type": "application/json", Origin: api.base, Cookie: `${LOCAL_COOKIE}=${localSecret(TOKEN)}` };
  await setAi(api, false);
  const asked = await start();
  const link = await fetch(`${api.base}/api/agent`, { method: "PUT", headers, body: JSON.stringify({ kind: "local", url: helper.url, model: "new-model" }) });
  await findModels([]);
  assert.deepEqual([asked.status, asked.data], [503, { error: "AI is off" }]);
  assert.deepEqual([link.status, await link.json()], [409, { error: "AI is off", reason: "aiOff" }]);
  assert.deepEqual(helper.seen.map((s) => s.path), ["/v1/models"]);
  await setAi(api, true);
  assert.equal((await start()).status, 400);
  helperOff();
  assert.equal((await start()).data.error, "No helper is set up on your home server.");
});

test("with AI off, search goes by words and no vector is made or given, and each vector comes back later", async (t) => {
  t.after(() => useEmbedder(undefined));
  const embedder = { ...fakeEmbedder, model: MODEL };
  useEmbedder(embedder);
  const root = t9Brain();
  updateIndex(root);
  const made = await embedPending(root, embedder);
  const api = await apiFor(t, root);
  const find = async () => (await api.call("GET", "/api/find?q=dentist")).data;
  assert.equal((await find()).meaning, "query");
  await setAi(api, false);
  const off = await find();
  assert.deepEqual([off.meaning, off.hits[0].path], ["off", "topics/health-log.md"]);
  const added = await api.call("POST", "/api/add", { client_id: "w1", text: "Pay the rent invoice" });
  updateIndex(root);
  const feed = (await api.call("GET", "/api/notes")).data;
  assert.deepEqual([added.status, await embedPending(root, embedder),feed.vectors], [200, 0, []]);
  await setAi(api, true);
  assert.equal((await find()).meaning, "query");
  const later = (await api.call("GET", `/api/notes?since=${encodeURIComponent(feed.now)}`)).data;
  assert.equal(later.vectors.length, made);
});

test("doctor says that AI is off for a broken file, and shows no word", async () => {
  helperOn("http://127.0.0.1:9");
  writeFileSync(FILE, '{"ai":true,"words":["maple"');
  let text = "";
  await doctorCommand({ run: () => ({ ok: true, out: "" }), health: async () => true }, (part) => void (text += part));
  assert.match(text, /^broken +AI +off, because privacy\.json cannot be read/m);
  assert.match(text, /^set +home helper/m);
  assert.doesNotMatch(text, /maple/);
});
