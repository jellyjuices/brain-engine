import "fake-indexeddb/auto";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { encodeWav } from "@/lib/platform/wav.ts";
import { flush, list } from "@/lib/sync/outbox.ts";
import { pendingText } from "@/lib/sync/pending-text.ts";
import { queueVoice, queueVoiceAudio, registerVoiceWrite } from "@/lib/sync/voice.ts";
import { unlockTestVault } from "../../helpers.ts";
import { SAID, fakeServer, headerOf } from "../../voice-fakes.ts";

const DAY = "2026-12-09";

function recording() {
  return new Blob([encodeWav(new Float32Array(1600).fill(0.25), 16000)], { type: "audio/wav" });
}

beforeAll(async () => {
  await unlockTestVault();
  registerVoiceWrite();
});
afterEach(() => vi.unstubAllGlobals());

describe("a recording kept offline", () => {
  it("shows as a spoken journal entry while it waits", async () => {
    const kept = await queueVoice(recording(), DAY);
    expect(pendingText(kept)).toBe("Spoken journal entry");
  });

  it("is sent as wav once online, and its text lands as a journal entry", async () => {
    const kept = await queueVoice(recording(), DAY);
    const server = fakeServer();
    await flush();
    const [voice, journal] = server.sent;
    expect([
      voice?.path,
      voice?.type,
      await headerOf(voice?.body),
      journal?.path,
      journal?.body,
      await list(),
    ]).toEqual([
      "/api/voice",
      "audio/wav",
      ["RIFF", "WAVE"],
      "/api/journal",
      { title: "", text: SAID, date: DAY, client_id: kept.id },
      [],
    ]);
  });

  it("stays kept when the home server fails, for the next try", async () => {
    const kept = await queueVoice(recording(), DAY);
    const server = fakeServer({ voice: { status: 500, data: { error: "whisper failed" } } });
    await flush();
    expect([server.sent.map((s) => s.path), (await list()).map((i) => i.id)]).toEqual([
      ["/api/voice"],
      [kept.id],
    ]);
  });
});

describe("voice with a kept recording", () => {
  it("sends voice then journal then audio after flush", async () => {
    const webmBlob = new Blob(["webm bytes"], { type: "audio/webm" });
    const kept = await queueVoice(recording(), DAY, webmBlob);
    const server = fakeServer();
    await flush();
    expect(server.sent.map((s) => s.path)).toEqual([
      "/api/voice",
      "/api/journal",
      `/api/journal/audio?client_id=${kept.id}`,
    ]);
    const audio = server.sent[2]!;
    expect(audio.type).toBe("audio/webm");
    expect(await (audio.body as Blob).text()).toBe("webm bytes");
  });

  it("sends no audio when there is no original", async () => {
    await queueVoice(recording(), DAY);
    const server = fakeServer();
    await flush();
    expect(server.sent.map((s) => s.path)).toEqual(["/api/voice", "/api/journal"]);
  });

  it("sends journal then audio when queued separately", async () => {
    const journalItem = await queueVoice(recording(), DAY);
    const audioItem = await queueVoiceAudio(
      journalItem.id,
      new Blob(["webm bytes"], { type: "audio/webm" }),
    );
    const server = fakeServer();
    await flush();
    expect(server.sent.map((s) => s.path)).toEqual([
      "/api/voice",
      "/api/journal",
      `/api/journal/audio?client_id=${audioItem.payload.client_id}`,
    ]);
    const audio = server.sent[2]!;
    expect(audio.type).toBe("audio/webm");
    expect(await (audio.body as Blob).text()).toBe("webm bytes");
    expect(await list()).toEqual([]);
  });
});
