import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TOKEN, withApi, type Api } from "./api-helpers.ts";

async function sendAudio(
  a: Api,
  audio: Buffer,
  contentType: string,
  clientId?: string,
  auth: string | null = TOKEN,
) {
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

test("journal: a recording is kept with its entry, a second send replaces it, and it reads back", () =>
  withApi(async (a) => {
    const entry = await addEntry(a, "Walked home", "v1", "2026-11-14T09:30:00");
    const audioPath = `journal/audio/${entry.data.path.replace(/^journal\//, "").replace(/\.md$/, "")}.webm`;
    await sendAudio(a, Buffer.from("first bytes"), "audio/webm;codecs=opus", "v1");
    const r = await sendAudio(a, Buffer.from("second bytes"), "audio/webm", "v1");
    assert.deepEqual([r.status, r.data.audio], [200, audioPath]);
    assert.equal(readFileSync(join(a.root, audioPath), "utf8"), "second bytes");
    const noteText = readFileSync(join(a.root, entry.data.path), "utf8");
    assert.ok(noteText.includes(`audio: ${audioPath}`));
    assert.ok(noteText.includes("Walked home"));
    const read = await sendRead(a, entry.data.path);
    assert.deepEqual([read.status, read.data.type, read.data.audio], [200, "audio/webm", Buffer.from("second bytes").toString("base64")]);
  }));

test("journal: audio/mp4 gives a .m4a file, and undo of a delete brings the entry back with it", () =>
  withApi(async (a) => {
    const entry = await addEntry(a, "Rain today", "v2", "2026-11-14T10:00:00");
    const audioPath = (await sendAudio(a, Buffer.from("m4a bytes"), "audio/mp4", "v2")).data.audio;
    assert.match(audioPath, /^journal\/audio\/.+\.m4a$/);
    const del = await a.call("DELETE", `/api/notes/${entry.data.path}`);
    assert.equal((await a.call("POST", "/api/undo", { undo_id: del.data.undo_id })).status, 200);
    assert.ok(readFileSync(join(a.root, entry.data.path), "utf8").includes(`audio: ${audioPath}`));
    assert.equal(readFileSync(join(a.root, audioPath), "utf8"), "m4a bytes");
  }));

test("journal: a recording with a wrong type, no entry, no client id or no bytes is refused", () =>
  withApi(async (a) => {
    await addEntry(a, "Walked home", "v3", "2026-11-14T09:30:00");
    const bytes = Buffer.from("webm");
    const statuses = [
      await sendAudio(a, bytes, "audio/wav", "v3"),
      await sendAudio(a, bytes, "audio/webm", "unknown"),
      await sendAudio(a, bytes, "audio/webm"),
      await sendAudio(a, Buffer.alloc(0), "audio/webm", "v3"),
      await sendRead(a, "journal/2026-11-14-0930-walked-home.md"),
    ].map((r) => r.status);
    assert.deepEqual(statuses, [415, 404, 400, 400, 404]);
  }));
