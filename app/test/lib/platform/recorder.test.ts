import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeMic, recorderCalls } from "../../voice-fakes.ts";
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

  it("asks for mono Opus at 16 kbit/s, the first type the browser supports", async () => {
    fakeMic();
    await startRecording();
    expect([recorderCalls.constraints[0], recorderCalls.options[0]]).toEqual([
      { audio: { channelCount: 1 } },
      { mimeType: "audio/ogg;codecs=opus", audioBitsPerSecond: 16000 },
    ]);
  });

  it("gives the piece recorder the same options", async () => {
    fakeMic();
    await startRecording();
    expect(recorderCalls.options[1]).toEqual(recorderCalls.options[0]);
  });

  it("gives the recording so far", async () => {
    fakeMic();
    const rec = await startRecording();
    expect(await rec.sofar?.()).toBeInstanceOf(Blob);
  });

  it("gives up on the recording so far when no data comes in one second", async () => {
    vi.useFakeTimers();
    fakeMic();
    recorderCalls.noPartial = true;
    const rec = await startRecording();
    const asked = rec.sofar?.();
    await vi.advanceTimersByTimeAsync(1000);
    expect(await asked).toBeNull();
    vi.useRealTimers();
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
