import { test } from "node:test";
import assert from "node:assert/strict";
import { cut, good } from "./helper-fake.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import type { Api } from "./api-helpers.ts";
import { askAbout, helperApi, LINE, QUESTION, runJobs, saveAnswer, SUMMARY } from "./groups-helpers.ts";

const ENTRY = "Bought cedar boards for the garden shed today.";

interface Row {
  kind: string;
  path: string;
  text: string;
  title?: string;
  group?: { id: string; state: string; reason?: string; items?: { id: string; kind: string }[] };
}

const unsorted = async (api: Api, auth?: string): Promise<{ count: number; items: Row[] }> => (await api.call("GET", "/api/unsorted", undefined, auth)).data;
const answerRows = (rows: Row[]) => rows.filter((r) => r.kind === "answer");
const saveJournal = (api: Api) => api.call("POST", "/api/journal", { date: "2026-11-23", text: ENTRY, created_at: "2026-11-23T08:15:00" });

test("with the helper on, a saved answer shows as one Unsorted row that waits for the helper", async (t) => {
  const { api } = await helperApi(t);
  askAbout(api.root, "now", "full");
  const saved = await saveAnswer(api);
  const list = await unsorted(api);
  assert.deepEqual([list.count, answerRows(list.items).map((r) => [r.path, r.text, r.title, r.group?.id, r.group?.state])], [1, [["me/now.md", LINE, QUESTION, saved.data.job, "waiting"]]]);
});

test("an answer row the helper has read is ready and carries the found items", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  fake.replies.push(good(SUMMARY));
  await runJobs(api.root);
  const [row] = answerRows((await unsorted(api)).items);
  assert.deepEqual([row.group?.state, row.group?.items?.map((i) => i.kind)], ["ready", ["todo", "fact", "note", "goal_idea"]]);
});

test("an answer row whose job failed shows the reason in owner words", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  fake.replies.push(cut("{"), cut("{"));
  await runJobs(api.root);
  const [row] = answerRows((await unsorted(api)).items);
  assert.deepEqual([row.group?.state, row.group?.reason, row.group?.items], ["failed", "The helper's answer could not be read.", undefined]);
});

test("a journal row carries its split group while the helper waits on it", async (t) => {
  const { api } = await helperApi(t);
  const saved = await saveJournal(api);
  const rows = (await unsorted(api)).items.map((r) => [r.kind, r.path, r.group?.id, r.group?.state]);
  assert.deepEqual(rows, [["journal", saved.data.path, saved.data.job, "waiting"]]);
});

test("once its group is kept, an answer row leaves Unsorted", async (t) => {
  const { api, fake } = await helperApi(t);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  fake.replies.push(good(SUMMARY));
  await runJobs(api.root);
  const [row] = answerRows((await unsorted(api)).items);
  await api.call("POST", "/api/groups/keep", { id: row.group!.id, keep: [row.group!.items![0].id] });
  assert.deepEqual(answerRows((await unsorted(api)).items), []);
});

test("with the helper off, answers do not show in Unsorted and a journal row carries no group", async (t) => {
  const { api } = await helperApi(t, false);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  await saveJournal(api);
  const list = await unsorted(api);
  assert.deepEqual([list.count, list.items.map((r) => [r.kind, r.group])], [1, [["journal", undefined]]]);
});

test("an agent's Unsorted read shows no answer rows and no groups", async (t) => {
  const { api } = await helperApi(t);
  askAbout(api.root, "now", "full");
  await saveAnswer(api);
  await saveJournal(api);
  const list = await unsorted(api, issueAgentToken(api.agentFile));
  assert.deepEqual(list.items.map((r) => [r.kind, r.group]), [["journal", undefined]]);
});
