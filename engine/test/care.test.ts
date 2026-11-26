import { test } from "node:test";
import assert from "node:assert/strict";
import { good } from "./helper-fake.ts";
import { openGroups } from "../src/helper/groups.ts";
import { findJob } from "../src/helper/store.ts";
import { needsCare } from "../shared/care/index.ts";
import type { Api } from "./api-helpers.ts";
import { askAbout, EMPTY, helperApi, QUESTION, runJobs } from "./groups-helpers.ts";

const HARD = "Most nights lately I don’t want to live.";
const CALM = "The garden shed is half built.";

const saveIntake = (api: Api, raw: string) => api.call("POST", "/api/intake/save", { lens: "now", question: QUESTION, line: "Nights are hard.", raw });
const saveJournal = (api: Api, text: string) => api.call("POST", "/api/journal", { date: "2026-11-23", text, created_at: "2026-11-23T22:40:00" });
const addJournal = (api: Api, text: string) => api.call("POST", "/api/add", { client_id: "6f1c2d3e-0000-4000-8000-000000000001", kind: "journal", text });

const SAVES = [
  { name: "an intake save", save: (api: Api, text: string) => saveIntake(api, text) },
  { name: "a journal entry", save: saveJournal },
  { name: "a journal add", save: addJournal },
];

for (const helper of [true, false]) {
  for (const c of SAVES) {
    test(`${c.name} with self-harm words returns care with the helper ${helper ? "on" : "off"}`, async (t) => {
      const { api } = await helperApi(t, helper);
      askAbout(api.root, "now", "full");
      const saved = await c.save(api, HARD);
      assert.deepEqual([saved.status, saved.data.care], [200, true]);
    });
  }
}

for (const c of SAVES) {
  test(`${c.name} with no such words returns no care`, async (t) => {
    const { api } = await helperApi(t);
    askAbout(api.root, "now", "full");
    const saved = await c.save(api, CALM);
    assert.deepEqual([saved.status, saved.data.care], [200, undefined]);
  });
}

test("with the helper on, a care answer's job carries care and its group stays open with nothing found", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  const saved = await saveIntake(api, HARD);
  fake.replies.push(good(EMPTY));
  await runJobs(api.root);
  const [group] = openGroups(api.root);
  assert.deepEqual([findJob(api.root, saved.data.job)?.care, group?.id, group?.care, group?.state], [true, saved.data.job, true, "ready"]);
});

test("a split the model flags with care shows care on its journal group, even with nothing found", async (t) => {
  const { api, fake } = await helperApi(t);
  const saved = await saveJournal(api, CALM);
  fake.replies.push(good({ care: true, items: [] }));
  await runJobs(api.root);
  const [group] = openGroups(api.root);
  assert.deepEqual([group?.id, group?.care, group?.items], [saved.data.job, true, []]);
});

test("the care words match across curly and straight apostrophes and any case", () => {
  assert.deepEqual([needsCare("I DON’T WANT TO LIVE"), needsCare("I don't want to live"), needsCare("I want to live well")], [true, true, false]);
});

test("I want to die is a hit", () => {
  assert.equal(needsCare("Some nights I want to die."), true);
});

test("want to diet is calm", () => {
  assert.equal(needsCare("I want to diet before the wedding."), false);
});

test("cut myself some slack is calm", () => {
  assert.equal(needsCare("I should cut myself some slack this week."), false);
});

test("cut myself alone is still a hit", () => {
  assert.equal(needsCare("Lately I cut myself."), true);
});
