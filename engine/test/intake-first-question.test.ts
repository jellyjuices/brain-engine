import { type TestContext, test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { readSettings, stagesDone } from "../src/intake/lenses.ts";
import { writeSettings } from "../src/intake/settings.ts";
import { listThreads } from "../src/intake/threads.ts";
import { apiBrain, apiFor, type Api } from "./api-helpers.ts";
import { STARTER } from "./fixture.ts";

const SKILL = ".claude/skills/intake";
const DUMP = { stage: "dump", question: "What is on your mind? Type anything, one per line." };
const DAY = { stage: "day", lens: "day", question: "Walk me through yesterday, from waking up." };
const WORK_DAY = { stage: "work-day", lens: "day", question: "Walk me through your last work day, from the first message." };
const ANSWER = "Slow coffee, then two calls.";

async function stageApi(t: TestContext): Promise<Api> {
  const root = apiBrain();
  mkdirSync(join(root, SKILL), { recursive: true });
  for (const file of ["stages.md", "stages-work.md"]) cpSync(join(STARTER, SKILL, file), join(root, SKILL, file));
  writeSettings(root, { stop_word: "pause", stages_done: { setup: "2026-11-01" } });
  return apiFor(t, root);
}

async function waiting(api: Api, key: string): Promise<string[]> {
  const { data } = await api.call("GET", "/api/intake/next");
  const phases = [...data.tracks.self, ...data.tracks.work] as { key: string; questions: { question: string }[] }[];
  return phases.find((p) => p.key === key)!.questions.map((q) => q.question);
}

const read = (api: Api, path: string) => readFileSync(join(api.root, path), "utf8");
const inbox = (api: Api) => readdirSync(join(api.root, "inbox")).filter((f) => f.endsWith(".md"));

const undoable = [
  { name: "a save for Work day", path: "/api/intake/save", body: { ...WORK_DAY, line: ANSWER }, status: "talked" },
  { name: "a skip of Work day", path: "/api/intake/skip", body: { stage: "W3", question: WORK_DAY.question }, status: "parked" },
  { name: "a skip of Brain dump", path: "/api/intake/skip", body: DUMP, status: undefined },
];

for (const c of undoable) {
  test(`${c.name} takes the first question away, and one undo puts it back`, async (t) => {
    const api = await stageApi(t);
    const key = c.body.question === DUMP.question ? "dump" : "work-day";
    const sent = await api.call("POST", c.path, c.body);
    assert.deepEqual([sent.status, await waiting(api, key), listThreads(api.root)[0]?.status], [200, [], c.status]);
    const undone = await api.call("POST", "/api/undo", { id: sent.data.undo_id });
    assert.deepEqual([undone.status, await waiting(api, key), listThreads(api.root)], [200, [c.body.question], []]);
  });
}

test("only an answer to a work stage is marked work, and a second send with the same client_id adds no line", async (t) => {
  const api = await stageApi(t);
  await api.call("POST", "/api/intake/save", { ...DAY, line: ANSWER });
  const work = { ...WORK_DAY, line: "First message at nine.", client_id: "7d0c1c52" };
  await api.call("POST", "/api/intake/save", work);
  const again = await api.call("POST", "/api/intake/save", work);
  assert.deepEqual([again.status, again.data], [200, { path: "me/day.md", created: false }]);
  const lines = read(api, "me/day.md").split("\n").filter((l) => /^- (Slow|First)/.test(l));
  assert.deepEqual(lines, [`- ${ANSWER} · by owner`, "- First message at nine. · work · by owner"]);
  assert.deepEqual(Object.keys(stagesDone(readSettings(api.root))), ["setup"]);
});

test("three lines for Brain dump make three Inbox items once, mark the stage done and leave me/ alone", async (t) => {
  const api = await stageApi(t);
  const body = { ...DUMP, line: "Dentist, invoice, passport", raw: "Book a dentist\nSend the March invoice\nRenew my passport", client_id: "91ab03fe" };
  const saved = await api.call("POST", "/api/intake/save", body);
  await api.call("POST", "/api/intake/save", body);
  assert.deepEqual([saved.status, saved.data.paths.length, saved.data.undo_id], [200, 3, undefined]);
  const items = inbox(api).map((f) => read(api, `inbox/${f}`));
  assert.deepEqual(items.map((i) => [/tags: \[intake\]|- intake/.test(i), i.trim().split("\n").at(-1)]).sort(), [[true, "Book a dentist"], [true, "Renew my passport"], [true, "Send the March invoice"]]);
  assert.equal(existsSync(join(api.root, "me")), false);
  assert.deepEqual(await waiting(api, "dump"), []);
});

test("the track route changes the track and keeps the stages already done", async (t) => {
  const api = await stageApi(t);
  const res = await api.call("POST", "/api/intake/track", { track: "work" });
  assert.deepEqual([res.status, res.data], [200, { track: "work" }]);
  assert.deepEqual(readSettings(api.root), { stop_word: "pause", stages_done: { setup: "2026-11-01" }, track: "work" });
});

const refused = [
  { why: "a save with an unknown stage", path: "/api/intake/save", body: { ...DAY, stage: "W99", line: ANSWER }, error: /^unknown stage W99\. Use a number 0 to 12, W1 to W11, a stage name or a lens\.$/ },
  { why: "a skip with an unknown stage", path: "/api/intake/skip", body: { ...DUMP, stage: "99" }, error: /^unknown stage 99\. Use a number 0 to 12/ },
  { why: "a stage that has no first question", path: "/api/intake/skip", body: { ...DUMP, stage: "work-scoped" }, error: /has no first question/ },
  { why: "a lens that is not the lens of the stage", path: "/api/intake/save", body: { ...DUMP, lens: "day", line: ANSWER }, error: /does not save to the lens day/ },
  { why: "a save with no stage and no lens", path: "/api/intake/save", body: { question: DAY.question, line: ANSWER }, error: /Missing "lens"/ },
  { why: "a skip with no stage of a question that is not saved", path: "/api/intake/skip", body: { question: DAY.question }, error: /No thread matches/ },
  { why: "an unknown track", path: "/api/intake/track", body: { track: "both" }, error: /unknown track both\. Use work or self\./ },
];

for (const c of refused) {
  test(`${c.why} gives 400 and writes nothing`, async (t) => {
    const api = await stageApi(t);
    const before = readSettings(api.root);
    const res = await api.call("POST", c.path, c.body);
    assert.equal(res.status, 400);
    assert.match(res.data.error, c.error);
    assert.deepEqual([inbox(api), existsSync(join(api.root, "me")), readSettings(api.root)], [[], false, before]);
  });
}

test("a save with no stage does not keep a question that was not saved before, as today", async (t) => {
  const api = await stageApi(t);
  await api.call("POST", "/api/intake/save", { lens: "day", question: WORK_DAY.question, line: ANSWER });
  assert.deepEqual([listThreads(api.root), read(api, "me/day.md").includes(`- ${ANSWER} · by owner`)], [[], true]);
});
