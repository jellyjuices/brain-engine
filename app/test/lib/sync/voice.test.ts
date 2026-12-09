import "fake-indexeddb/auto";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { encodeWav } from "@/lib/platform/wav.ts";
import { flush, list } from "@/lib/sync/outbox.ts";
import { pendingText } from "@/lib/sync/pending-text.ts";
import { queueVoice, registerVoiceWrite } from "@/lib/sync/voice.ts";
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
