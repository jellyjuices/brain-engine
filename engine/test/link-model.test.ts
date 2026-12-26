import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { apiFor, TOKEN, type Api } from "./api-helpers.ts";
import { TEST_CONFIG } from "./fixture.ts";
import { cut, fakeHelper, good, HOLD, REDIRECT, refused } from "./helper-fake.ts";
import { helperConfig } from "../src/helper/config.ts";
import { linkModel } from "../src/helper/link-model.ts";
import { helperAnswering, REASONS } from "../src/helper/runner.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import { LOCAL_COOKIE, localSecret } from "../src/interface/server-auth.ts";

const ENV = join(TEST_CONFIG, "env");
const OLD_TOKEN = "made-up-old-token";
const YES = good({ ok: true });
const COOKIE = { Cookie: `${LOCAL_COOKIE}=${localSecret(TOKEN)}` };
const envText = () => readFileSync(ENV, "utf8");
const setLines = (url: string) => `BRAIN_HELPER_URL=${url}\nBRAIN_HELPER_MODEL=old-model\nBRAIN_HELPER_TOKEN=${OLD_TOKEN}\nBRAIN_HELPER_MODEL_SPLIT=large-model\n`;
const OLD_ENV = `# Paths\nNODE=/usr/bin/node\n${setLines("http://127.0.0.1:9")}# BRAIN_HELPER_URL=an example\nEXTRA=keep`;

async function fake(t: TestContext, ...replies: unknown[]) {
  const helper = await fakeHelper();
  t.after(helper.close);
  helper.replies.push(...replies);
  return helper;
}

async function putAgent(api: Api, body: unknown, headers: Record<string, string> = COOKIE) {
  const res = await fetch(`${api.base}/api/agent`, { method: "PUT", headers: { "Content-Type": "application/json", Origin: api.base, ...headers }, body: JSON.stringify(body) });
  return { status: res.status, text: await res.text() };
}

const inBash = (key: string) => spawnSync("bash", ["-c", `. "${ENV}"; printf '%s' "\${${key}:-}"`], { encoding: "utf8" }).stdout;

test("a good check links the model, drops the lines of the old server and keeps every other line", async (t) => {
  const helper = await fake(t, YES);
  writeFileSync(ENV, OLD_ENV, { mode: 0o644 });
  const model = `org/mo'del "7b":q4 $HOME \`x\` \\ ~é`;
  const put = await putAgent(await apiFor(t), { kind: "local", url: `${helper.url}/`, model });
  assert.deepEqual([put.status, JSON.parse(put.text)], [200, { kind: "local", name: model }]);
  assert.ok(envText().startsWith("# Paths\nNODE=/usr/bin/node\n# BRAIN_HELPER_URL=an example\nEXTRA=keep\nBRAIN_HELPER_URL="), envText());
  assert.deepEqual(helperConfig("split"), { url: helper.url, model });
  assert.deepEqual([inBash("BRAIN_HELPER_URL"), inBash("BRAIN_HELPER_MODEL")], [helper.url, model]);
  assert.equal(statSync(ENV).mode & 0o777, 0o600);
  assert.deepEqual(helper.seen.map((s) => [s.body.model, s.auth]), [[model, undefined]]);
});

test("a new model at the same address keeps the token and the models of single jobs", async (t) => {
  const helper = await fake(t, YES);
  writeFileSync(ENV, setLines(helper.url));
  await linkModel(helper.url, "new-model");
  assert.deepEqual([helperConfig(), helperConfig("split")?.model], [{ url: helper.url, model: "new-model", token: OLD_TOKEN }, "large-model"]);
  assert.equal(helper.seen[0].auth, `Bearer ${OLD_TOKEN}`);
});

test("two calls at once run one after the other and leave the lines of the last one only", async (t) => {
  const [first, last] = [await fake(t, YES), await fake(t, YES)];
  writeFileSync(ENV, setLines(last.url));
  await Promise.all([linkModel(first.url, "first-model"), linkModel(last.url, "last-model")]);
  assert.equal(envText(), `BRAIN_HELPER_URL=${last.url}\nBRAIN_HELPER_MODEL=last-model\n`);
  assert.deepEqual([...first.seen, ...last.seen].map((s) => s.auth), [undefined, undefined]);
});

test("a token in the old config file does not come back for a new address", async (t) => {
  const helper = await fake(t, YES);
  const home = mkdtempSync(join(tmpdir(), "brain-home-"));
  const old = { HOME: process.env.HOME, BRAIN_HOME: process.env.BRAIN_HOME };
  t.after(() => {
    process.env.BRAIN_CONFIG = TEST_CONFIG;
    process.env.HOME = old.HOME;
    delete process.env.BRAIN_HOME;
    Object.assign(process.env, old.BRAIN_HOME && { BRAIN_HOME: old.BRAIN_HOME });
  });
  mkdirSync(join(home, ".config/brain"), { recursive: true });
  mkdirSync(join(home, "notes/.config"), { recursive: true });
  const pointer = join(home, ".config/brain/env");
  writeFileSync(pointer, `BRAIN_HOME=${home}/notes\n${setLines("http://127.0.0.1:9")}`);
  Object.assign(process.env, { HOME: home, BRAIN_HOME: join(home, "notes") });
  delete process.env.BRAIN_CONFIG;
  await linkModel(helper.url, "new-model");
  assert.deepEqual([helperConfig("split"), readFileSync(pointer, "utf8")], [{ url: helper.url, model: "new-model" }, `BRAIN_HOME=${home}/notes\n`]);
});

const BAD_CHECKS: [string, unknown, string][] = [
  ["asks for a token", refused(401, "unauthorized"), REASONS.token],
  ["is busy", refused(503, "loading"), REASONS.busy],
  ["does not know the model", refused(404, { code: "model_not_found" }), REASONS.model],
  ["sends the chat to another host", REDIRECT, REASONS.refused],
  ["gives no answer that can be read", cut("Hello"), REASONS.unreadable],
  ["is too slow", HOLD, REASONS.slow],
];

for (const [name, reply, words] of BAD_CHECKS) {
  test(`a server that ${name} gives 400 with the reason and changes nothing`, async (t) => {
    const helper = await fake(t, reply);
    writeFileSync(ENV, OLD_ENV);
    const api = await apiFor(t);
    const limit = AbortSignal.timeout.bind(AbortSignal);
    t.mock.method(AbortSignal, "timeout", (ms: number) => limit(ms === 90_000 && reply === HOLD ? 30 : ms));
    const put = await putAgent(api, { kind: "local", url: helper.url, model: "new-model" });
    assert.deepEqual([put.status, JSON.parse(put.text).error, envText(), helperAnswering()], [400, words, OLD_ENV, true]);
    assert.deepEqual([put.text.includes(OLD_TOKEN), helper.seen.map((s) => s.auth)], [false, [undefined]]);
  });
}

test("a server that is not running gives 400 and changes nothing", async (t) => {
  const helper = await fake(t);
  helper.close();
  writeFileSync(ENV, OLD_ENV);
  const put = await putAgent(await apiFor(t), { kind: "local", url: helper.url, model: "new-model" });
  assert.deepEqual([put.status, JSON.parse(put.text).reason, envText(), helperAnswering()], [400, "down", OLD_ENV, true]);
});

const HERE = "http://127.0.0.1:9";
const BAD_PICKS: [string, Record<string, unknown>][] = [
  ["another machine", { url: "http://192.168.1.20:8080" }],
  ["a name that only starts with localhost", { url: "http://localhost.evil.com:8080" }],
  ["https", { url: "https://127.0.0.1:8080" }],
  ["a user and a password", { url: "http://sam:secret@127.0.0.1:8080" }],
  ["a line break in the address", { url: "http://127.0.0.1:80\n80" }],
  ["a line break in the model", { model: "good\nEXTRA=bad" }],
  ["an empty model", { model: "  " }],
  ["another kind", { kind: "robot" }],
];

for (const [name, change] of BAD_PICKS) {
  test(`a pick with ${name} is 400 and changes nothing`, async (t) => {
    writeFileSync(ENV, OLD_ENV);
    const put = await putAgent(await apiFor(t), { kind: "local", url: HERE, model: "new-model", ...change });
    assert.deepEqual([put.status, "reason" in JSON.parse(put.text), envText()], [400, false, OLD_ENV]);
  });
}

test("the agent token and a call from the Worker get 403 on both routes", async (t) => {
  writeFileSync(ENV, OLD_ENV);
  const api = await apiFor(t);
  const agent = { Authorization: `Bearer ${issueAgentToken(api.agentFile)}` };
  const worker = { Authorization: `Bearer ${TOKEN}` };
  const tunnel = { ...worker, ...COOKIE, "Cf-Ray": "made-up" };
  const pick = { kind: "local", url: HERE, model: "new-model" };
  const puts = await Promise.all([agent, worker, tunnel].map((headers) => putAgent(api, pick, headers)));
  const gets = await Promise.all([agent, worker, tunnel].map((headers) => fetch(`${api.base}/api/models`, { headers })));
  assert.deepEqual([...puts, ...gets].map((r) => r.status), [403, 403, 403, 403, 403, 403]);
  assert.deepEqual([JSON.parse(puts[1].text), envText()], [{ error: "Do this on your home server" }, OLD_ENV]);
});
