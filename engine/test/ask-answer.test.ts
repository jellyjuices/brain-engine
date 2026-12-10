import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { fakeHelper, type FakeHelper, good, HOLD, helperOff, helperOn } from "./helper-fake.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import { TOOLS } from "../src/interface/mcp/tools.ts";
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

test("the answer routes are not MCP tools", () => {
  assert.deepEqual(TOOLS.map((tool) => tool.def.name).filter((n) => ["start_answer", "read_answer"].includes(n)), []);
});
