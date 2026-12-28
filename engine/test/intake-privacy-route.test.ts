import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { apiFor } from "./api-helpers.ts";

const PATH = "/api/intake/privacy";

type Parts = { part: string; level: string }[];

const levelOf = (parts: Parts, slug: string) => parts.find((p) => p.part === slug)?.level;

test("GET gives the 9 parts with their levels, without profile", async (t) => {
  const api = await apiFor(t);
  const { status, data } = await api.call("GET", PATH);
  assert.equal(status, 200);
  assert.deepEqual(
    data.parts.map((p: Parts[number]) => p.part),
    ["now", "day", "people", "values", "wellbeing", "story", "identity", "mindset", "future"],
  );
  assert.equal(levelOf(data.parts, "now"), "full");
  assert.equal(levelOf(data.parts, "wellbeing"), "headline");
});

test("PUT on a part with no note makes the note, keeps the level and logs it", async (t) => {
  const api = await apiFor(t);
  assert.equal(existsSync(join(api.root, "me/story.md")), false);
  const { status, data } = await api.call("PUT", PATH, { part: "story", level: "skip" });
  assert.equal(status, 200);
  assert.equal(levelOf(data.parts, "story"), "skip");
  assert.match(readFileSync(join(api.root, "me/story.md"), "utf8"), /^privacy: skip$/m);
  assert.equal(levelOf((await api.call("GET", PATH)).data.parts, "story"), "skip");
  assert.match(readFileSync(join(api.root, ".log.jsonl"), "utf8"), /lens story privacy set to skip/);
});

test("PUT changes no line that is already in the note", async (t) => {
  const api = await apiFor(t);
  await api.call("PUT", PATH, { part: "now", level: "full" });
  const note = join(api.root, "me/now.md");
  writeFileSync(note, `${readFileSync(note, "utf8")}\n- 2026-11-01 · An old answer.\n`);
  await api.call("PUT", PATH, { part: "now", level: "skip" });
  assert.match(readFileSync(note, "utf8"), /- 2026-11-01 · An old answer\./);
});

test("PUT refuses a bad level, profile and a missing part with 400", async (t) => {
  const api = await apiFor(t);
  for (const body of [{ part: "now", level: "short" }, { part: "profile", level: "skip" }, { level: "skip" }]) {
    assert.equal((await api.call("PUT", PATH, body)).status, 400, JSON.stringify(body));
  }
  assert.equal(existsSync(join(api.root, "me/now.md")), false);
});

test("the agent token gets 403 on both", async (t) => {
  const api = await apiFor(t);
  writeFileSync(api.agentFile, "agent-test-token\n");
  assert.equal((await api.call("GET", PATH, undefined, "agent-test-token")).status, 403);
  assert.equal((await api.call("PUT", PATH, { part: "now", level: "skip" }, "agent-test-token")).status, 403);
});
