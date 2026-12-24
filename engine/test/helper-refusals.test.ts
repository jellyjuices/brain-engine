import { test } from "node:test";
import assert from "node:assert/strict";
import { fakeHelper, good, HOLD, MODEL, refused, setHelperLines } from "./helper-fake.ts";
import { ask, type Ask, HelperError, type Reason, REASONS } from "../src/helper/runner.ts";

const TOKEN = "made-up-device-token";
const BUSY = "The helper is busy, or its model is not loaded.";
const schema = { type: "object", properties: { answer: { type: "string" } }, required: ["answer"], additionalProperties: false };
const question: Ask = { kind: "ask_answer", system: "Answer.", user: "What is next?", schema, maxTokens: 400, temperature: 0.2 };
const answer = { answer: "Buy cedar boards." };
const coded = (code: string, message: string) => ({ message, type: code, code });

async function door(t: { after: (fn: () => void) => void }, ...replies: unknown[]) {
  const fake = await fakeHelper();
  t.after(fake.close);
  setHelperLines({ BRAIN_HELPER_URL: fake.url, BRAIN_HELPER_MODEL: MODEL, BRAIN_HELPER_TOKEN: TOKEN });
  fake.replies.push(...replies);
  return fake;
}

async function failureOf(): Promise<HelperError> {
  try {
    await ask(question);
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
  { name: "a model name it does not know (404)", reply: refused(404, coded("model_not_found", "Not found.")), reason: "model", words: "The helper does not know the model name. Run setup again on your home server.", waits: false },
  { name: "an error behind it (502)", reply: refused(502, coded("upstream_error", "HTTP 500")), reason: "refused", words: "The helper could not answer.", waits: false },
];

for (const c of REFUSALS) {
  test(`a server that refuses with ${c.name} gives one plain reason and one call`, async (t) => {
    const fake = await door(t, c.reply);
    const failed = await failureOf();
    assert.deepEqual([failed.reason, failed.message, failed.waits, fake.seen.length], [c.reason, c.words, c.waits, 1]);
  });
}

test("a server that does not answer in time is too slow", async (t) => {
  await door(t, HOLD);
  const limit = AbortSignal.timeout.bind(AbortSignal);
  t.mock.method(AbortSignal, "timeout", () => limit(30));
  assert.equal((await failureOf()).message, REASONS.slow);
});

test("a server that knows the model again after a fix still gets the answer shape", async (t) => {
  const fake = await door(t, refused(400, coded("model_not_found", "Not found.")), good(answer));
  await failureOf();
  assert.deepEqual([await ask(question), fake.seen.map((s) => "response_format" in s.body)], [answer, [true, true]]);
});

test("a server that answers 400 with and without the shape gets the shape again next time", async (t) => {
  const bad = refused(400, coded("invalid_request_error", "Bad request."));
  const fake = await door(t, bad, bad, good(answer));
  await failureOf();
  assert.deepEqual([await ask(question), fake.seen.map((s) => "response_format" in s.body)], [answer, [true, false, true]]);
});
