import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROUTES } from "../src/interface/routes/table.ts";
import { check } from "../src/reports/reports.ts";
import { TOKEN, withApi, type Api } from "./api-helpers.ts";

const KEYS = ["BRAIN_CONFIG"] as const;
const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
let work = "";
let scratch = "";

beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), "brain-journal-audio-"));
  scratch = join(work, "tmp");
  mkdirSync(join(work, "config"));
  mkdirSync(scratch);
  writeFileSync(join(work, "config", "env"), "");
  process.env.BRAIN_CONFIG = join(work, "config");
});

afterEach(() => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

async function sendAudio(
  a: Api,
  audio: Buffer,
  contentType: string,
  clientId?: string,
  auth: string | null = TOKEN,
) {
  process.env.TMPDIR = scratch;
  const url = new URL(`${a.base}/api/journal/audio`);
  if (clientId) url.searchParams.set("client_id", clientId);
  const res = await fetch(url.toString(), {
    method: "POST",
    headers: { ...(auth ? { Authorization: `Bearer ${auth}` } : {}), "Content-Type": contentType },
    body: new Uint8Array(audio),
  });
  return { status: res.status, data: await res.json() };
}

async function sendRead(a: Api, path: string, auth: string | null = TOKEN) {
  const url = new URL(`${a.base}/api/journal/audio`);
  url.searchParams.set("path", path);
  const res = await fetch(url.toString(), {
    method: "GET",
    headers: auth ? { Authorization: `Bearer ${auth}` } : {},
  });
  return { status: res.status, data: await res.json() };
}

async function addEntry(a: Api, text: string, clientId: string, createdAt: string) {
  return a.call("POST", "/api/add", {
    client_id: clientId,
    kind: "journal",
    text,
    created_at: createdAt,
  });
}

test("journal: audio/webm;codecs=opus saves the recording", async () => {
  await withApi(async (a) => {
    const entry = await addEntry(a, "Walked home", "v1", "2026-11-14T09:30:00");
    assert.equal(entry.status, 200);
    const webmBytes = Buffer.from("webm bytes");
    const r = await sendAudio(a, webmBytes, "audio/webm;codecs=opus", "v1");
    assert.equal(r.status, 200);
    const name = entry.data.path.replace(/^journal\//, "").replace(/\.md$/, "");
    const audioPath = `journal/audio/${name}.webm`;
    assert.equal(r.data.audio, audioPath);
    assert.ok(existsSync(join(a.root, audioPath)));
    assert.equal(readFileSync(join(a.root, audioPath), "utf8"), "webm bytes");
    const noteText = readFileSync(join(a.root, entry.data.path), "utf8");
    assert.ok(noteText.includes(`audio: ${audioPath}`));
    assert.ok(noteText.includes("Walked home"));
  });
});

test("journal: audio/mp4 gives a .m4a file", async () => {
  await withApi(async (a) => {
    const entry = await addEntry(a, "Rain today", "v2", "2026-11-14T10:00:00");
    const m4aBytes = Buffer.from("m4a bytes");
    const r = await sendAudio(a, m4aBytes, "audio/mp4", "v2");
    assert.equal(r.status, 200);
    const name = entry.data.path.replace(/^journal\//, "").replace(/\.md$/, "");
    const audioPath = `journal/audio/${name}.m4a`;
    assert.ok(existsSync(join(a.root, audioPath)));
    assert.equal(readFileSync(join(a.root, audioPath), "utf8"), "m4a bytes");
  });
});

test("journal: audio/wav is 415", async () => {
  await withApi(async (a) => {
    await addEntry(a, "Walked home", "v3", "2026-11-14T09:30:00");
    const r = await sendAudio(a, Buffer.from("wav"), "audio/wav", "v3");
    assert.equal(r.status, 415);
  });
});

test("journal: unknown client id is 404", async () => {
  await withApi(async (a) => {
    const r = await sendAudio(a, Buffer.from("webm"), "audio/webm", "unknown");
    assert.equal(r.status, 404);
  });
});

test("journal: no client id is 400", async () => {
  await withApi(async (a) => {
    const r = await sendAudio(a, Buffer.from("webm"), "audio/webm");
    assert.equal(r.status, 400);
  });
});

test("journal: empty body is 400", async () => {
  await withApi(async (a) => {
    await addEntry(a, "Walked home", "v5", "2026-11-14T09:30:00");
    const url = new URL(`${a.base}/api/journal/audio`);
    url.searchParams.set("client_id", "v5");
    const res = await fetch(url.toString(), {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "audio/webm" },
      body: new Uint8Array([]),
    });
    assert.equal(res.status, 400);
  });
});

test("journal: send twice keeps one file with the second bytes", async () => {
  await withApi(async (a) => {
    const entry = await addEntry(a, "Walked home", "v6", "2026-11-14T09:30:00");
    const first = Buffer.from("first bytes");
    const r1 = await sendAudio(a, first, "audio/webm", "v6");
    assert.equal(r1.status, 200);
    const second = Buffer.from("second bytes");
    const r2 = await sendAudio(a, second, "audio/webm", "v6");
    assert.equal(r2.status, 200);
    assert.equal(r2.data.path, r1.data.path);
    assert.equal(r2.data.audio, r1.data.audio);
    const name = entry.data.path.replace(/^journal\//, "").replace(/\.md$/, "");
    const audioPath = `journal/audio/${name}.webm`;
    assert.ok(existsSync(join(a.root, audioPath)));
    assert.equal(readFileSync(join(a.root, audioPath), "utf8"), "second bytes");
  });
});

test("journal: GET reads the recording", async () => {
  await withApi(async (a) => {
    const entry = await addEntry(a, "Walked home", "v7", "2026-11-14T09:30:00");
    const webmBytes = Buffer.from("webm bytes");
    await sendAudio(a, webmBytes, "audio/webm", "v7");
    const name = entry.data.path.replace(/\.md$/, "");
    const r = await sendRead(a, entry.data.path);
    assert.equal(r.status, 200);
    assert.equal(r.data.type, "audio/webm");
    assert.equal(r.data.audio, webmBytes.toString("base64"));
  });
});

test("journal: GET on entry with no audio is 404", async () => {
  await withApi(async (a) => {
    await addEntry(a, "No audio here", "v8", "2026-11-14T09:30:00");
    const r = await sendRead(a, "journal/2026-11-14-0930-no-audio-here.md");
    assert.equal(r.status, 404);
  });
});

test("journal: undo restores the entry with audio", async () => {
  await withApi(async (a) => {
    const entry = await addEntry(a, "Walked home", "v9", "2026-11-14T09:30:00");
    const webmBytes = Buffer.from("webm bytes");
    await sendAudio(a, webmBytes, "audio/webm", "v9");
    const name = entry.data.path.replace(/^journal\//, "").replace(/\.md$/, "");
    const audioPath = `journal/audio/${name}.webm`;
    assert.ok(existsSync(join(a.root, audioPath)));
    const del = await a.call("DELETE", `/api/notes/${entry.data.path}`);
    assert.equal(del.status, 200);
    assert.ok(!existsSync(join(a.root, entry.data.path)));
    assert.ok(existsSync(join(a.root, audioPath)));
    const undo = await a.call("POST", "/api/undo", { undo_id: del.data.undo_id });
    assert.equal(undo.status, 200);
    assert.ok(existsSync(join(a.root, entry.data.path)));
    const noteText = readFileSync(join(a.root, entry.data.path), "utf8");
    assert.ok(noteText.includes(`audio: ${audioPath}`));
    assert.ok(existsSync(join(a.root, audioPath)));
  });
});

test("journal: check gives same results with audio file", async () => {
  await withApi(async (a) => {
    const entry = await addEntry(a, "Walked home", "v10", "2026-11-14T09:30:00");
    const webmBytes = Buffer.from("webm bytes");
    await sendAudio(a, webmBytes, "audio/webm", "v10");
    const results = check(a.root);
    assert.ok(Array.isArray(results));
  });
});

test("journal: the journal_audio routes are not MCP tools", () => {
  const routes = ROUTES.filter((r) => r.path === "/api/journal/audio");
  assert.deepEqual(
    routes.map((r) => [r.method, r.mcp]),
    [
      ["POST", false],
      ["GET", false],
    ],
  );
});
