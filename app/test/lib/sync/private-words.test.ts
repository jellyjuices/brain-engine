import "fake-indexeddb/auto";
import { chunkNote } from "@shared/search/index.ts";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { isLocked, privateWords } from "@/lib/notes/locks.ts";
import { noteSource } from "@/lib/search/note-source.ts";
import { allNotes, clearStore, forgetCache, putNotes } from "@/lib/storage/store.ts";
import { loadVectors, saveVectors } from "@/lib/storage/vectors.ts";
import { startAskAnswer } from "@/lib/sync/ask-api.ts";
import { liveState, onLiveChange } from "@/lib/sync/live-state.ts";
import { fetchPrivacy } from "@/lib/sync/privacy-api.ts";
import { resetSyncState, startSync } from "@/lib/sync/sync.ts";
import { note, unlockTestVault } from "../../helpers.ts";

const NOW = "2026-11-05T09:00:00.000Z";
const FIELDS = { type: "Topic", meta: { type: "Topic" } };
const SLEEP = note("topics/sleep.md", "Dr. Osei says to keep the same hour.", FIELDS);
const GLAZE = note("topics/glaze.md", "The ash glaze runs.", FIELDS);

const server = { privacy: {} as object, urls: [] as string[], bodies: [] as unknown[] };
let stop: () => void;

function answer(url: string) {
  if (url === "/api/privacy") return server.privacy;
  if (url === "/api/ask/answer") return { id: "a1" };
  return { now: NOW, notes: [] };
}

function lockedPaths() {
  return (liveState().notes ?? []).filter(isLocked).map(({ path }) => path);
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  resetSyncState();
  await clearStore();
  await putNotes([SLEEP, GLAZE]);
  Object.assign(server, { privacy: { ai: true, words: ["Dr. Osei"] }, urls: [], bodies: [] });
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    server.urls.push(url);
    if (init?.body) server.bodies.push(JSON.parse(String(init.body)));
    return new Response(JSON.stringify(answer(url)));
  });
  stop = onLiveChange(() => undefined);
});

afterEach(() => {
  stop();
  vi.unstubAllGlobals();
});

describe("the word list from the home server", () => {
  it("a changed list moves the lock on the next read, with no read of the notes", async () => {
    await fetchPrivacy();
    await vi.waitFor(() => expect(lockedPaths()).toEqual([SLEEP.path]));
    server.privacy = { ai: true, words: ["glaze"] };
    await fetchPrivacy();
    await vi.waitFor(() => expect(lockedPaths()).toEqual([GLAZE.path]));
    expect(server.urls).toEqual(["/api/privacy", "/api/privacy"]);
  });

  it("stays on the device, so notes lock offline after the app locks", async () => {
    await fetchPrivacy();
    stop();
    forgetCache();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    stop = onLiveChange(() => undefined);
    await vi.waitFor(() => expect(lockedPaths()).toEqual([SLEEP.path]));
  });

  it("a home server that cannot read its list opens no note", async () => {
    await fetchPrivacy();
    server.privacy = { ai: false, words: [], broken: true };
    await fetchPrivacy();
    expect(privateWords()).toEqual(["Dr. Osei"]);
  });

  it("a changed list reads all notes again only when a note has fields the app cannot read", async () => {
    await fetchPrivacy();
    await putNotes([note("topics/broken.md", "The rent goes up.")]);
    server.privacy = { ai: true, words: ["salary"] };
    server.urls = [];
    const end = startSync();
    await vi.waitFor(() =>
      expect(server.urls.filter((url) => url === "/api/notes")).toHaveLength(2),
    );
    end();
  });
});

describe("AI and a locked note", () => {
  it("the vectors of a note that locks leave the device", async () => {
    const ids = [SLEEP, GLAZE].map((one) => chunkNote(one.path, noteSource(one))[0]!.id);
    const vectors = ids.map((id) => ({ id, hash: "h", vec: btoa("ab") }));
    await saveVectors("arctic-xs-1", vectors, true);
    await fetchPrivacy();
    expect([...(await loadVectors()).keys()]).toEqual([ids[1]]);
  });

  it("a question sends no line of a locked note to the helper", async () => {
    await fetchPrivacy();
    expect(await allNotes()).toHaveLength(2);
    const lines = [SLEEP, GLAZE].map(({ path, title }) => ({ path, title, line: 1, text: "" }));
    await startAskAnswer("What runs?", lines);
    expect(server.bodies).toEqual([
      { question: "What runs?", lines: [{ path: GLAZE.path, line: 1 }] },
    ]);
  });
});
