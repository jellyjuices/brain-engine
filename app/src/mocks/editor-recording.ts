import { bytesToBase64 } from "@/lib/platform/base64.ts";
import { encodeWav, WAV_TYPE } from "@/lib/platform/wav.ts";

const RATE = 8000;
const SECONDS = 24;

function hum(_: unknown, at: number) {
  const time = at / RATE;
  return 0.12 * Math.sin(2 * Math.PI * 196 * time) * Math.abs(Math.sin(Math.PI * time));
}

function sampleRecording() {
  const samples = Float32Array.from({ length: RATE * SECONDS }, hum);
  const audio = bytesToBase64(new Uint8Array(encodeWav(samples, RATE)));
  return new Response(JSON.stringify({ type: WAV_TYPE, audio }), { status: 200 });
}

export function serveRecording() {
  const real = window.fetch;
  window.fetch = async (input, init) =>
    String(input).startsWith("/api/journal/audio") ? sampleRecording() : real(input, init);
  return () => {
    window.fetch = real;
  };
}
