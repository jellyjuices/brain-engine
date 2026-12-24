import { test } from "node:test";
import assert from "node:assert/strict";
import { BAD_REQUEST, cut, fakeHelper, fencedReply, good, helperOff, helperOn, MODEL, notReady, REDIRECT, setHelperLines } from "./helper-fake.ts";
import { helperConfig } from "../src/helper/config.ts";
import { ask, type Ask, HelperError, warm } from "../src/helper/runner.ts";

const schema = {
  type: "object",
  properties: { items: { type: "array", items: { type: "object", properties: { text: { type: "string" }, check: { type: "boolean" } }, required: ["text", "check"], additionalProperties: false } } },
  required: ["items"],
  additionalProperties: false,
};
const split: Ask = { kind: "split", system: "Sort the file.", user: "<file>Buy cedar boards.</file>", schema, maxTokens: 4000, temperature: 0.2 };
const answer = { items: [{ text: "Buy cedar boards", check: false }] };

const configCases: [string, Record<string, string>, boolean][] = [
  ["no lines", {}, false],
  ["a URL with no model", { BRAIN_HELPER_URL: "http://127.0.0.1:5050" }, false],
  ["a model with no URL", { BRAIN_HELPER_MODEL: MODEL }, false],
  ["a URL on another host", { BRAIN_HELPER_URL: "http://192.168.1.20:5050", BRAIN_HELPER_MODEL: MODEL }, false],
  ["a loopback URL and a model", { BRAIN_HELPER_URL: "http://localhost:5050/", BRAIN_HELPER_MODEL: MODEL }, true],
];

for (const [name, lines, on] of configCases) {
  test(`helperConfig with ${name} is ${on ? "on" : "off"}`, () => {
    setHelperLines(lines);
    assert.equal(helperConfig() !== null, on);
  });
}

test("helperConfig reads a change in the config with no restart", () => {
  helperOn("http://127.0.0.1:5050");
  const before = helperConfig();
  helperOff();
  assert.deepEqual([before, helperConfig()], [{ url: "http://127.0.0.1:5050", model: MODEL }, null]);
});

test("ask sends only OpenAI chat fields: the cap, no thinking and the schema", async (t) => {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  fake.replies.push(good(answer));
  const value = await ask(split);
  const sent = fake.seen[0].body;
  assert.deepEqual([value, Object.keys(sent).sort(), sent.max_tokens, sent.response_format.type], [answer, ["max_tokens", "messages", "model", "reasoning_effort", "response_format", "stream", "temperature"], 4000, "json_schema"]);
});

test("ask with response_format sends the schema once, and never in the system message", async (t) => {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  fake.replies.push(good(answer));
  await ask(split);
  assert.deepEqual([fake.seen[0].body.messages[0].content, fake.seen[0].body.response_format.json_schema.schema], ["Sort the file.", schema]);
});

test("a server that refuses response_format gets the kind's own system text, with no schema text added", async (t) => {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  fake.replies.push(BAD_REQUEST, good(answer));
  await ask(split);
  assert.deepEqual(fake.seen.map((s) => s.body.messages[0].content), ["Sort the file.", "Sort the file."]);
});

test("a server that refuses response_format with 400 gets the same ask with no format", async (t) => {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  fake.replies.push(BAD_REQUEST, good(answer));
  const value = await ask(split);
  assert.deepEqual([value, fake.seen.map((s) => "response_format" in s.body)], [answer, [true, false]]);
});

test("after one 400 on response_format, later asks to that server leave it out", async (t) => {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  fake.replies.push(BAD_REQUEST, good(answer), good(answer));
  await ask(split);
  await ask(split);
  assert.deepEqual(fake.seen.map((s) => "response_format" in s.body), [true, false, false]);
});

test("ask reads an answer wrapped in a json code fence", async (t) => {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  fake.replies.push(fencedReply(answer));
  assert.deepEqual(await ask(split), answer);
});

const DOOR_TOKEN = "jd_6f1c2a9e4b7d40c8a3e5f2b1d9c7e6a4";
const tokenCases: [string, Record<string, string>, string[]][] = [
  ["a helper token sends it as a bearer token", { BRAIN_HELPER_TOKEN: DOOR_TOKEN }, [`Bearer ${DOOR_TOKEN}`]],
  ["no helper token sends no authorization", {}, []],
];

for (const [name, extra, expected] of tokenCases) {
  test(`ask with ${name}`, async (t) => {
    const fake = await fakeHelper();
    t.after(fake.close);
    setHelperLines({ BRAIN_HELPER_URL: fake.url, BRAIN_HELPER_MODEL: MODEL, ...extra });
    fake.replies.push(good(answer));
    await ask(split);
    assert.deepEqual(fake.seen.flatMap((s) => (s.auth ? [s.auth] : [])), expected);
  });
}

test("ask retries once when the first reply ends on length", async (t) => {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  fake.replies.push(cut('{"items": [   '), good(answer));
  assert.deepEqual(await ask(split), answer);
});

test("ask retries once when the first reply fails the guard", async (t) => {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  fake.replies.push(good({ items: [{ text: "Buy cedar boards", check: false, extra: 1 }] }), good(answer));
  assert.deepEqual(await ask(split), answer);
});

test("two bad replies fail with an owner-words reason", async (t) => {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  fake.replies.push(cut("   "), good("not an object"));
  await assert.rejects(ask(split), { message: "The helper's answer could not be read." });
});

test("a refused connection fails at once as not running", async () => {
  const fake = await fakeHelper();
  fake.close();
  helperOn(fake.url);
  await assert.rejects(ask(split), (e: unknown) => e instanceof HelperError && e.message === "The helper is not running on your home server.");
});

for (const status of [429, 503]) {
  test(`a model server that answers ${status} counts as busy, so the job waits`, async (t) => {
    const fake = await fakeHelper();
    t.after(fake.close);
    helperOn(fake.url);
    fake.replies.push(notReady(status));
    await assert.rejects(ask(split), { reason: "busy", waits: true, status });
  });
}

for (const status of [500, 502, 504]) {
  test(`a model server that answers ${status} fails the job in the open, with no silent retry`, async (t) => {
    const fake = await fakeHelper();
    t.after(fake.close);
    helperOn(fake.url);
    fake.replies.push(notReady(status));
    await assert.rejects(ask(split), { reason: "refused", status });
  });
}

test("a redirect from the helper fails the call and is not followed", async (t) => {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  fake.replies.push(REDIRECT);
  await assert.rejects(ask(split), { message: "The helper could not answer." });
});

test("ask with no helper set up fails as off", async () => {
  helperOff();
  await assert.rejects(ask(split), { message: "No helper is set up on your home server." });
});

test("warm loads the intake model with a one-token job on the standard path", async (t) => {
  const fake = await fakeHelper();
  t.after(fake.close);
  setHelperLines({ BRAIN_HELPER_URL: fake.url, BRAIN_HELPER_MODEL: MODEL, BRAIN_HELPER_MODEL_INTAKE_SUMMARY: "large-model:35b" });
  fake.replies.push(cut("{"));
  await warm();
  assert.deepEqual(fake.seen.map((s) => [s.path, s.body.model, s.body.max_tokens, s.body.response_format.type]), [["/v1/chat/completions", "large-model:35b", 1, "json_schema"]]);
});
