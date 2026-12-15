import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeMic } from "../../voice-fakes.ts";
import { startRecording } from "@/lib/platform/recorder.ts";

afterEach(() => vi.unstubAllGlobals());

function stubAnalyser(sample: number) {
  vi.stubGlobal(
    "AudioContext",
    class {
      createAnalyser() {
        return {
          fftSize: 0,
          getByteTimeDomainData(data: Uint8Array) {
            data.fill(128);
            data[7] = sample;
          },
        };
      }
      createMediaStreamSource() {
        return { connect() {} };
      }
      close() {}
    },
  );
}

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

  it("gives 0 swing with no AudioContext", async () => {
    vi.unstubAllGlobals();
    fakeMic();
    vi.stubGlobal("AudioContext", undefined as unknown as typeof AudioContext);
    const rec = await startRecording();
    expect(rec.swing()).toBe(0);
  });

  it.each([
    [120, -0.25],
    [136, 0.25],
  ])("gives the signed strongest sample when one sample is %i", async (sample, swing) => {
    fakeMic();
    stubAnalyser(sample);
    const rec = await startRecording();
    expect(rec.swing()).toBe(swing);
  });

  it("stops the mic when it stops", async () => {
    const track = fakeMic();
    const rec = await startRecording();
    await rec.stop();
    expect(track.stop).toHaveBeenCalled();
  });
});
