import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fakeHelper, helperOn } from "./helper-fake.ts";
import { HelperError } from "../src/helper/runner.ts";
import { listJobs } from "../src/helper/store.ts";
import { DOWN_RETRY, idleJobs, KINDS, type KindRun, startJobs } from "../src/helper/worker.ts";
import { apiBrain } from "./api-helpers.ts";

const NOTHING = { msg: "split: nothing found", files: [], counts: { items: 0 } };

function seedFileNote(root: string): void {
  mkdirSync(join(root, "resources"), { recursive: true });
  writeFileSync(join(root, "resources/shed-plan.md"), "---\ntype: Note\ntitle: shed-plan\ndescription: A file.\nasks: [split]\n---\n\nBuy cedar boards.\n");
}

function downThenUp(): { run: KindRun; secondCall: Promise<void> } {
  let calls = 0;
  let called = () => {};
  const secondCall = new Promise<void>((done) => (called = done));
  const run: KindRun = async () => {
    calls += 1;
    if (calls === 1) throw new HelperError("down");
    called();
    return NOTHING;
  };
  return { run, secondCall };
}

async function brainWithDownHelper(t: { after: (fn: () => void) => void }, retryMs: number, run: KindRun): Promise<string> {
  const fake = await fakeHelper();
  const real = { split: KINDS.split, ms: DOWN_RETRY.ms };
  t.after(() => {
    fake.close();
    KINDS.split = real.split;
    DOWN_RETRY.ms = real.ms;
  });
  helperOn(fake.url);
  KINDS.split = run;
  DOWN_RETRY.ms = retryMs;
  const root = apiBrain();
  seedFileNote(root);
  return root;
}

test("a job that found the helper down runs again by itself when the helper is back", async (t) => {
  const helper = downThenUp();
  const root = await brainWithDownHelper(t, 5, helper.run);
  startJobs(root);
  await helper.secondCall;
  await idleJobs(root);
  assert.deepEqual(listJobs(root).map((j) => [j.state, j.tries]), [["done", 1]]);
});

for (const reason of ["down", "busy"] as const) {
  test(`a job that found the helper ${reason} waits and does not count a try`, async (t) => {
    const root = await brainWithDownHelper(t, 3_600_000, async () => {
      throw new HelperError(reason);
    });
    startJobs(root);
    await idleJobs(root);
    assert.deepEqual(listJobs(root).map((j) => [j.state, j.tries]), [["waiting", 0]]);
  });
}
