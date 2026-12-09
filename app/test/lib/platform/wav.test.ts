import { describe, expect, it } from "vitest";
import { encodeWav, resample } from "@/lib/platform/wav.ts";

describe("wav for whisper", () => {
  it("writes a 16 kHz mono 16-bit PCM header and the samples", () => {
    const view = new DataView(encodeWav(new Float32Array([0, 1, -1]), 16000));
    expect([
      view.byteLength,
      view.getUint16(20, true),
      view.getUint16(22, true),
      view.getUint32(24, true),
      view.getUint16(34, true),
      view.getUint32(40, true),
      view.getInt16(44, true),
      view.getInt16(46, true),
      view.getInt16(48, true),
    ]).toEqual([50, 1, 1, 16000, 16, 6, 0, 32767, -32768]);
  });

  it("takes 48 kHz down to 16 kHz with a third of the samples", () => {
    const loud = resample(new Float32Array(4800).fill(0.5), 48000, 16000);
    expect([loud.length, loud[0], loud.at(-1)]).toEqual([1600, 0.5, 0.5]);
  });
});
