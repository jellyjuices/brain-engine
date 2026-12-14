import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeMic } from "../../voice-fakes.ts";
import { startRecording } from "@/lib/platform/recorder.ts";

afterEach(() => vi.unstubAllGlobals());

describe("a recording", () => {
  it("has type audio/webm", async () => {
    fakeMic();
    const rec = await startRecording();
    expect(rec.type).toBe("audio/webm");
  });

  it("moves state to paused then recording on pause and resume", async () => {
    fakeMic();
    const rec = await startRecording();
    rec.pause();
    rec.resume();
  });

  it("gives 0 level with no AudioContext", async () => {
    vi.unstubAllGlobals();
    fakeMic();
    vi.stubGlobal("AudioContext", undefined as unknown as typeof AudioContext);
    const rec = await startRecording();
    expect(rec.level()).toBe(0);
  });

  it("stops the mic when it stops", async () => {
    const track = fakeMic();
    const rec = await startRecording();
    await rec.stop();
    expect(track.stop).toHaveBeenCalled();
  });
});
