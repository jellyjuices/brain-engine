import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { fakeHelper, type FakeHelper, good, helperOff, helperOn } from "./helper-fake.ts";
import { apiFor, type Api } from "./api-helpers.ts";

const NOTE_PATH = "projects/garden-shed.md";

async function setUp(t: { after: (fn: () => void) => void }): Promise<{ api: Api; fake: FakeHelper }> {
  const fake = await fakeHelper();
  t.after(fake.close);
  helperOn(fake.url);
  const api = await apiFor(t);
  const notePath = "projects/garden-shed.md";
  writeFileSync(
    join(api.root, notePath),
    "---\ntype: Project\ntitle: Garden shed\ndescription: Build a small shed.\n---\n\n# Notes\n\n- 2026-01-01 \u00b7 Started planning the shed.\n- 2026-01-05 \u00b7 by qwen \u00b7 Added cedar to the list.\n- 2026-01-10 \u00b7 Changed the roof design.\n",
  );
  return { api, fake };
}

async function settled(api: Api, id: string): Promise<any> {
  for (let i = 0; i < 100; i++) {
    const read = await api.call("GET", `/api/ask/answer?id=${id}`);
    if (read.data.state !== "working") return read.data;
    await wait(20);
  }
  throw new Error("The answer never settled.");
}

test("a subject with dated lines returns 200 and an id", async (t) => {
  const { api, fake } = await setUp(t);
  fake.replies.push(good({ answer: "The shed grew from planning to a changed design.", cites: ["projects/garden-shed.md:9"] }));
  const start = await api.call("POST", "/api/changes/answer", { path: NOTE_PATH });
  assert.equal(start.status, 200);
  assert.ok(start.data.id);
  const result = await settled(api, start.data.id);
  assert.equal(result.state, "done");
  assert.equal(result.answer, "The shed grew from planning to a changed design.");
});

test("the prompt lists only lines from that subject", async (t) => {
  const { api, fake } = await setUp(t);
  fake.replies.push(good({ answer: "Done.", cites: ["projects/garden-shed.md:9"] }));
  const start = await api.call("POST", "/api/changes/answer", { path: NOTE_PATH });
  assert.equal(start.status, 200);
  const result = await settled(api, start.data.id);
  assert.equal(result.state, "done");
  const seen = fake.seen.find((s) => s.path === "/v1/chat/completions");
  assert.ok(seen);
  const body = seen.body as Record<string, unknown>;
  const user = (body.messages as any[]).find((m: any) => m.role === "user")?.content;
  assert.ok(typeof user === "string");
  assert.ok(user.includes("projects/garden-shed.md"));
  assert.ok(user.includes("Started planning the shed"));
  assert.ok(user.includes("Changed the roof design"));
  assert.ok(!user.includes("Buy cedar boards"));
});

test("a missing path is 400", async (t) => {
  const { api } = await setUp(t);
  const result = await api.call("POST", "/api/changes/answer", {});
  assert.equal(result.status, 400);
});

test("an unknown path is 404", async (t) => {
  const { api } = await setUp(t);
  const result = await api.call("POST", "/api/changes/answer", { path: "no/such/file.md" });
  assert.equal(result.status, 404);
});

test("with the helper off, it is 503", async (t) => {
  const { api } = await setUp(t);
  helperOff();
  const result = await api.call("POST", "/api/changes/answer", { path: NOTE_PATH });
  assert.equal(result.status, 503);
});
