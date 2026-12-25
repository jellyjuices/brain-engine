import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fakeHelper, good, MODEL, setHelperLines } from "./helper-fake.ts";
import { apiBrain } from "./api-helpers.ts";
import { helperConfig } from "../src/helper/config.ts";
import { listJobs } from "../src/helper/store.ts";
import { idleJobs, startJobs } from "../src/helper/worker.ts";

const URL = "http://127.0.0.1:5050";
const LARGE = "large-model:35b";
const KINDS = ["split", "enrich", "questions", "intake_summary", "pull", "ask_answer"];
const modelsWith = (lines: Record<string, string>) => {
  setHelperLines(lines);
  return KINDS.map((kind) => helperConfig(kind)?.model);
};

const configCases: [string, Record<string, string>, boolean][] = [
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

test("with no line for a job, every job uses the main model", () => {
  assert.deepEqual(modelsWith({ BRAIN_HELPER_URL: URL, BRAIN_HELPER_MODEL: MODEL }), KINDS.map(() => MODEL));
});

for (const kind of KINDS) {
  test(`a line for ${kind} changes the model of that job only`, () => {
    const models = modelsWith({ BRAIN_HELPER_URL: URL, BRAIN_HELPER_MODEL: MODEL, [`BRAIN_HELPER_MODEL_${kind.toUpperCase()}`]: LARGE });
    assert.deepEqual(models, KINDS.map((k) => (k === kind ? LARGE : MODEL)));
  });
}

test("an empty line for a job falls back to the main model", () => {
  assert.equal(modelsWith({ BRAIN_HELPER_URL: URL, BRAIN_HELPER_MODEL: MODEL, BRAIN_HELPER_MODEL_SPLIT: "" })[0], MODEL);
});

test("a line for a job does not turn the helper on without the main model", () => {
  assert.equal(modelsWith({ BRAIN_HELPER_URL: URL, BRAIN_HELPER_MODEL_SPLIT: LARGE })[0], undefined);
});

test("a job asks its own model and is marked with that model", async (t) => {
  const fake = await fakeHelper();
  t.after(fake.close);
  setHelperLines({ BRAIN_HELPER_URL: fake.url, BRAIN_HELPER_MODEL: MODEL, BRAIN_HELPER_MODEL_SPLIT: LARGE });
  fake.replies.push(good({ items: [], care: true }));
  const root = apiBrain();
  mkdirSync(join(root, "resources"), { recursive: true });
  writeFileSync(join(root, "resources/shed-plan.md"), "---\ntype: Note\ntitle: shed-plan\ndescription: A file.\nasks: [split]\n---\n\nBuy cedar boards.\n");
  startJobs(root);
  await idleJobs(root);
  assert.deepEqual([listJobs(root).map((j) => [j.kind, j.state, j.by]), fake.seen.map((s) => s.body.model)], [[["split", "done", LARGE]], [LARGE]]);
});
