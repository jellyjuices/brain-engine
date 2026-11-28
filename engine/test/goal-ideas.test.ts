import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync } from "node:fs";
import { join } from "node:path";
import { LOG_FILE } from "../src/core/notes.ts";
import { startApi } from "./api-helpers.ts";
import { findJob, pruneJobs, saveJob } from "../src/helper/store.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import { makeBrain } from "./fixture.ts";

const JOB = "0a1b2c3d";
const NOTE = "journal/2026-11-12-a.md";

type Idea = { id: string; text: string; note: string; at: string };

async function withIdeas(t: TestContext, ideas = ["Build a cabin", "Learn Spanish"]) {
  const root = makeBrain();
  saveJob(root, { id: JOB, kind: "intake_summary", note: NOTE, state: "done", tries: 1, made: "2026-11-12T08:00:00", finished: "2026-11-12T09:00:00", closed: "2026-11-12T09:00:00", goal_ideas: ideas });
  const api = await startApi({}, root);
  t.after(() => api.close());
  const list = async (): Promise<Idea[]> => (await api.call("GET", "/api/goal-ideas")).data.ideas;
  const texts = async () => (await list()).map((i) => i.text);
  return { api, list, texts };
}

test("goal ideas list the kept ideas with where they came from", async (t) => {
  const { list } = await withIdeas(t);
  assert.deepEqual((await list()).map((i) => [i.text, i.note, i.at]), [
    ["Build a cabin", NOTE, "2026-11-12"],
    ["Learn Spanish", NOTE, "2026-11-12"],
  ]);
});

test("no kept ideas gives an empty list", async (t) => {
  const { list } = await withIdeas(t, []);
  assert.deepEqual(await list(), []);
});

test("ideas of a keep that was undone do not show", async (t) => {
  const { api, list } = await withIdeas(t);
  saveJob(api.root, { ...findJob(api.root, JOB)!, undo_id: "9f9f9f9f" });
  const shown = (await list()).length;
  appendFileSync(join(api.root, LOG_FILE),JSON.stringify({ at: "2026-11-13T09:00:00", msg: "undo: keep", undoes: "9f9f9f9f" }) + "\n");
  assert.deepEqual([shown, (await list()).length], [2, 0]);
});

test("decline removes one idea, logs it, and undo brings it back", async (t) => {
  const { api, list, texts } = await withIdeas(t);
  const [first] = await list();
  const res = await api.call("POST", "/api/goal-ideas/decline", { id: first!.id });
  assert.deepEqual([res.status, await texts()], [200, ["Learn Spanish"]]);
  assert.match(res.data.undo_id, /^[0-9a-f]{8}$/);
  await api.call("POST", "/api/undo", { id: res.data.undo_id });
  assert.deepEqual(await texts(), ["Build a cabin", "Learn Spanish"]);
});

test("declining the last idea leaves no ideas on the job, and a second decline is refused", async (t) => {
  const { api, list } = await withIdeas(t, ["Build a cabin"]);
  const [only] = await list();
  await api.call("POST", "/api/goal-ideas/decline", { id: only!.id });
  const again = await api.call("POST", "/api/goal-ideas/decline", { id: only!.id });
  assert.deepEqual([await list(), findJob(api.root, JOB)?.goal_ideas, again.status], [[], undefined, 400]);
});

test("two identical ideas in one job have their own ids, and decline removes only one", async (t) => {
  const { api, list, texts } = await withIdeas(t, ["Build a cabin", "Build a cabin"]);
  const [first, second] = await list();
  const declined = await api.call("POST", "/api/goal-ideas/decline", { id: first!.id });
  assert.deepEqual([first!.id === second!.id, declined.status, await texts()], [false, 200, ["Build a cabin"]]);
});

test("decline with the agent token is refused", async (t) => {
  const { api, list } = await withIdeas(t);
  const [first] = await list();
  const res = await api.call("POST", "/api/goal-ideas/decline", { id: first!.id }, issueAgentToken(api.agentFile));
  assert.deepEqual([res.status, (await list()).length], [403, 2]);
});

test("making a goal with an idea clears the idea in the goal's own change, and undo puts both back", async (t) => {
  const { api, list, texts } = await withIdeas(t);
  const [first] = await list();
  const res = await api.call("POST", "/api/notes", { type: "Goal", title: "Build a cabin", areas: ["fitness"], idea: first!.id });
  assert.deepEqual([res.status, res.data.created, await texts()], [200, true, ["Learn Spanish"]]);
  await api.call("POST", "/api/undo", { id: res.data.undo_id });
  assert.deepEqual([(await api.call("GET", "/api/goals")).data.goals, await texts()], [[], ["Build a cabin", "Learn Spanish"]]);
});

test("making a goal that already exists still clears the idea, and undo brings the idea back", async (t) => {
  const { api, list, texts } = await withIdeas(t);
  await api.call("POST", "/api/notes", { type: "Goal", title: "Build a cabin", areas: ["fitness"] });
  const [first] = await list();
  const again = await api.call("POST", "/api/notes", { type: "Goal", title: "Build a cabin", areas: ["fitness"], idea: first!.id });
  assert.deepEqual([again.data.created, await texts()], [false, ["Learn Spanish"]]);
  await api.call("POST", "/api/undo", { id: again.data.undo_id });
  assert.deepEqual(await texts(), ["Build a cabin", "Learn Spanish"]);
});

test("making a goal with an idea that is gone still makes the goal", async (t) => {
  const { api, texts } = await withIdeas(t);
  const res = await api.call("POST", "/api/notes", { type: "Goal", title: "Learn Spanish", areas: ["fitness"], idea: `${JOB}:nothere:0` });
  assert.deepEqual([res.status, res.data.created, (await texts()).length], [200, true, 2]);
});

test("an agent's idea on make note is ignored", async (t) => {
  const { api, list, texts } = await withIdeas(t);
  const [first] = await list();
  const res = await api.call("POST", "/api/notes", { type: "Goal", title: "Build a cabin", areas: ["fitness"], idea: first!.id }, issueAgentToken(api.agentFile));
  assert.deepEqual([res.status, res.data.created, await texts()], [200, true, ["Build a cabin", "Learn Spanish"]]);
});

test("the clean-up keeps an old done job that still has goal ideas waiting", async (t) => {
  const { api } = await withIdeas(t);
  saveJob(api.root, { ...findJob(api.root, JOB)!, finished: "2025-01-10T09:00:00" });
  pruneJobs(api.root, () => []);
  assert.deepEqual(findJob(api.root, JOB)?.goal_ideas, ["Build a cabin", "Learn Spanish"]);
});
