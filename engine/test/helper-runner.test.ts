import { test } from "node:test";
import assert from "node:assert/strict";
import { BAD_REQUEST, cut, fakeHelper, fencedReply, good, helperOff, helperOn, HOLD, MODEL, REDIRECT, refused, setHelperLines } from "./helper-fake.ts";
import { ENRICH_SYSTEM } from "../src/helper/enrich-ask.ts";
import { questionsSchema, questionsSystem } from "../src/helper/questions-ask.ts";
import { shapeRule } from "../src/helper/shape.ts";
import { SPLIT_SYSTEM } from "../src/helper/split-ask.ts";
import { SUMMARY_SYSTEM } from "../src/helper/summary-ask.ts";
import { ask, type Ask, HelperError, helperState, type Reason, REASONS, warm } from "../src/helper/runner.ts";
import { apiFor } from "./api-helpers.ts";

const schema = {
  type: "object",
  properties: { items: { type: "array", items: { type: "object", properties: { text: { type: "string" }, check: { type: "boolean" } }, required: ["text", "check"], additionalProperties: false } } },
  required: ["items"],
  additionalProperties: false,
};
const split: Ask = { kind: "split", system: "Sort the file.", user: "<file>Buy cedar boards.</file>", schema, maxTokens: 4000, temperature: 0.2 };
const answer = { items: [{ text: "Buy cedar boards", check: false }] };

test("ask sends only OpenAI chat fields: the cap, no thinking and the schema", async (t) => {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  fake.replies.push(good(answer));
  const value = await ask(split);
  const sent = fake.seen[0].body;
  assert.deepEqual([value, Object.keys(sent).sort(), sent.max_tokens, sent.response_format.type], [answer, ["max_tokens", "messages", "model", "reasoning_effort", "response_format", "stream", "temperature"], 4000, "json_schema"]);
});

test("a 400 on response_format gets the same ask with no format and no schema text, and later asks leave it out", async (t) => {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  fake.replies.push(BAD_REQUEST, good(answer), good(answer));
  assert.deepEqual([await ask(split), await ask(split)], [answer, answer]);
  assert.deepEqual(fake.seen.map((s) => ["response_format" in s.body, s.body.messages[0].content]), [[true, "Sort the file."], [false, "Sort the file."], [false, "Sort the file."]]);
  assert.deepEqual(fake.seen[0].body.response_format.json_schema.schema, schema);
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

const BUSY = "The helper is busy, or its model is not loaded.";
const coded = (code: string, message: string) => ({ message, type: code, code });

async function door(t: { after: (fn: () => void) => void }, ...replies: unknown[]) {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  fake.replies.push(...replies);
  return fake;
}

async function failureOf(): Promise<HelperError> {
  try {
    await ask(split);
  } catch (e) {
    return e as HelperError;
  }
  throw new Error("The ask did not fail.");
}

const REFUSALS: { name: string; reply: unknown; reason: Reason; words: string; waits: boolean }[] = [
  { name: "a token it does not know (401)", reply: refused(401, "unauthorized"), reason: "token", words: "The helper needs a valid token. Run setup again on your home server.", waits: false },
  { name: "a full queue (429)", reply: refused(429, coded("queue_full", "The queue is full.")), reason: "busy", words: BUSY, waits: true },
  { name: "a model that is not loaded (503)", reply: refused(503, coded("model_not_loaded", "It needs 20 GB free.")), reason: "busy", words: BUSY, waits: true },
  { name: "a model name it does not know (400)", reply: refused(400, coded("model_not_found", "Not found.")), reason: "model", words: "The helper does not know the model name. Run setup again on your home server.", waits: false },
  { name: "an error behind it (502)", reply: refused(502, coded("upstream_error", "HTTP 500")), reason: "refused", words: "The helper could not answer.", waits: false },
];

for (const c of REFUSALS) {
  test(`a server that refuses with ${c.name} gives one plain reason and one call`, async (t) => {
    const fake = await door(t, c.reply);
    const failed = await failureOf();
    assert.deepEqual([failed.reason, failed.message, failed.waits, fake.seen.length], [c.reason, c.words, c.waits, 1]);
  });
}

test("a server that does not answer in time is too slow, and counts as busy", async (t) => {
  await door(t, HOLD);
  const limit = AbortSignal.timeout.bind(AbortSignal);
  t.mock.method(AbortSignal, "timeout", () => limit(30));
  assert.deepEqual([(await failureOf()).message, helperState()], [REASONS.slow, "busy"]);
});

test("jobs and groups say busy after a full queue, on after an answer, and not answering when the helper is down", async (t) => {
  const fake = await door(t, refused(429, coded("queue_full", "The queue is full.")), good(answer));
  const api = await apiFor(t);
  const states = async () => [(await api.call("GET", "/api/jobs")).data.helper, (await api.call("GET", "/api/groups")).data.helper];
  await failureOf();
  const busy = await states();
  await ask(split);
  const on = await states();
  fake.close();
  await failureOf();
  assert.deepEqual([busy, on, await states()], [["busy", "busy"], ["on", "on"], ["not answering", "not answering"]]);
});

test("a server that knows the model again after a fix still gets the answer shape", async (t) => {
  const fake = await door(t, refused(400, coded("model_not_found", "Not found.")), good(answer));
  await failureOf();
  assert.deepEqual([await ask(split), fake.seen.map((s) => "response_format" in s.body)], [answer, [true, true]]);
});

test("a server that answers 400 with and without the shape gets the shape again next time", async (t) => {
  const bad = refused(400, coded("invalid_request_error", "Bad request."));
  const fake = await door(t, bad, bad, good(answer));
  await failureOf();
  assert.deepEqual([await ask(split), fake.seen.map((s) => "response_format" in s.body)], [answer, [true, false, true]]);
});

const exampleIn = (rule: string) => JSON.parse(rule.split("\n").at(-1)!) as Record<string, unknown>;

test("the shape rule shows the required keys only and names the optional ones, never the schema", () => {
  const item = { type: "object", properties: { text: { type: "string" }, when: { type: "string" } }, required: ["text"] };
  const rule = shapeRule({ type: "object", properties: { items: { type: "array", items: item }, count: { type: "integer" } }, required: ["items", "count"] });
  assert.deepEqual([exampleIn(rule), /"type"|"properties"/.test(rule), rule.includes('Add another key to an item ("when")')], [{ items: [{ text: "..." }], count: 0 }, false, true]);
});

test("each helper prompt ends with its example shape and holds no raw schema", () => {
  const prompts = [SPLIT_SYSTEM, ENRICH_SYSTEM, questionsSystem(questionsSchema(["story", "now"])), SUMMARY_SYSTEM];
  assert.deepEqual(prompts.map((system) => [Object.keys(exampleIn(system)), system.includes('"additionalProperties"')]), [
    [["items", "care"], false],
    [["facts"], false],
    [["questions"], false],
    [["todos", "facts", "notes", "questions", "goal_ideas", "care"], false],
  ]);
});
