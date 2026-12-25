import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { fakeHelper, type FakeHelper, good, HOLD, helperOff, helperOn } from "./helper-fake.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import { apiFor, type Api } from "./api-helpers.ts";

const SHED = "projects/garden-shed.md";
const QUESTION = "What do I need for the shed?";

async function setUp(t: { after: (fn: () => void) => void }): Promise<{ api: Api; fake: FakeHelper; lines: { path: string; line: number }[] }> {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  const api = await apiFor(t);
  const line = readFileSync(join(api.root, SHED), "utf8").split("\n").findIndex((l) => l.includes("Buy cedar")) + 1;
  return { api, fake, lines: [{ path: SHED, line }] };
}

async function settled(api: Api, id: string): Promise<any> {
  for (let i = 0; i < 100; i++) {
    const read = await api.call("GET", `/api/ask/answer?id=${id}`);
    if (read.data.state !== "working") return read.data;
    await wait(20);
  }
  throw new Error("The answer never settled.");
}

test("a good answer is done with its cites", async (t) => {
  const { api, fake, lines } = await setUp(t);
  const cite = `${SHED}:${lines[0].line}`;
  fake.replies.push(good({ answer: "Cedar boards.", cites: [cite] }));
  const start = await api.call("POST", "/api/ask/answer", { question: QUESTION, lines });
  assert.equal(start.status, 200);
  assert.deepEqual(await settled(api, start.data.id), { state: "done", answer: "Cedar boards.", cites: [cite] });
  const sent = fake.seen.find((s) => s.path === "/v1/chat/completions")!.body;
  assert.deepEqual([sent.temperature, sent.reasoning_effort, "keep_alive" in sent], [0.2, "none", false]);
  assert.match(sent.messages[1].content, new RegExp(`${cite} \\| - \\[ \\] Buy cedar boards`));
});

test("a made-up cite fails the guard in plain words", async (t) => {
  const { api, fake, lines } = await setUp(t);
  fake.replies.push(good({ answer: "Steel beams.", cites: [`${SHED}:99`] }));
  const start = await api.call("POST", "/api/ask/answer", { question: QUESTION, lines });
  assert.deepEqual(await settled(api, start.data.id), { state: "failed", error: "The answer named a line that is not in your notes." });
});

test("a second start while one works is busy", async (t) => {
  const { api, fake, lines } = await setUp(t);
  fake.replies.push(HOLD);
  const first = await api.call("POST", "/api/ask/answer", { question: QUESTION, lines });
  const second = await api.call("POST", "/api/ask/answer", { question: QUESTION, lines });
  assert.deepEqual([second.status, second.data.error], [409, "The helper is still answering a question. Try again soon."]);
  assert.equal((await api.call("GET", `/api/ask/answer?id=${first.data.id}`)).data.state, "working");
});

test("an unknown id is 404", async (t) => {
  const { api } = await setUp(t);
  const read = await api.call("GET", "/api/ask/answer?id=nope");
  assert.equal(read.status, 404);
});

test("with no helper, a start is 503 in owner words", async (t) => {
  const { api, lines } = await setUp(t);
  helperOff();
  const start = await api.call("POST", "/api/ask/answer", { question: QUESTION, lines });
  assert.deepEqual([start.status, start.data.error], [503, "No helper is set up on your home server."]);
});

test("an agent cannot start or read an answer", async (t) => {
  const { api, lines } = await setUp(t);
  const agent = issueAgentToken(api.agentFile);
  const start = await api.call("POST", "/api/ask/answer", { question: QUESTION, lines }, agent);
  const read = await api.call("GET", "/api/ask/answer?id=x", undefined, agent);
  assert.deepEqual([start.status, read.status], [403, 403]);
});

async function changesSetUp(t: { after: (fn: () => void) => void }): Promise<{ api: Api; fake: FakeHelper }> {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  const api = await apiFor(t);
  writeFileSync(
    join(api.root, SHED),
    "---\ntype: Project\ntitle: Garden shed\ndescription: Build a small shed.\n---\n\n# Notes\n\n- 2026-01-01 \u00b7 Started planning the shed.\n- 2026-01-05 \u00b7 by qwen \u00b7 Added cedar to the list.\n- 2026-01-10 \u00b7 Changed the roof design.\n",
  );
  return { api, fake };
}

test("a subject with dated lines is answered from only its own lines", async (t) => {
  const { api, fake } = await changesSetUp(t);
  fake.replies.push(good({ answer: "The shed grew from planning to a changed design.", cites: [`${SHED}:9`] }));
  const start = await api.call("POST", "/api/changes/answer", { path: SHED });
  assert.equal(start.status, 200);
  const result = await settled(api, start.data.id);
  assert.deepEqual([result.state, result.answer], ["done", "The shed grew from planning to a changed design."]);
  const user: string = fake.seen.find((s) => s.path === "/v1/chat/completions")!.body.messages[1].content;
  assert.match(user, /Started planning the shed/);
  assert.match(user, /Changed the roof design/);
  assert.doesNotMatch(user, /Buy cedar boards/);
});

test("a changes answer refuses a missing path, an unknown path and a helper that is off", async (t) => {
  const { api } = await changesSetUp(t);
  const missing = await api.call("POST", "/api/changes/answer", {});
  const unknown = await api.call("POST", "/api/changes/answer", { path: "no/such/file.md" });
  helperOff();
  const off = await api.call("POST", "/api/changes/answer", { path: SHED });
  assert.deepEqual([missing.status, unknown.status, off.status], [400, 404, 503]);
});
