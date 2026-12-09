export const WAV_TYPE = "audio/wav";
const WHISPER_RATE = 16000;
const DECODE_RATE = 48000;
const HEADER = 44;

export function resample(samples: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return samples;
  const length = Math.max(1, Math.round((samples.length * to) / from));
  const out = new Float32Array(length);
  const step = from / to;
  for (let i = 0; i < length; i++) {
    const at = i * step;
    const low = Math.min(Math.floor(at), samples.length - 1);
    const high = Math.min(low + 1, samples.length - 1);
    const part = at - low;
    out[i] = (samples[low] ?? 0) * (1 - part) + (samples[high] ?? 0) * part;
  }
  return out;
}

export function encodeWav(samples: Float32Array, rate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(HEADER + samples.length * 2);
  const view = new DataView(buffer);
  function text(at: number, word: string) {
    for (let i = 0; i < word.length; i++) view.setUint8(at + i, word.charCodeAt(i));
  }
  text(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, i) => {
    const clamped = Math.max(-1, Math.min(1, sample));
    view.setInt16(HEADER + i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  });
  return buffer;
}

function mono(audio: AudioBuffer): Float32Array {
  const out = new Float32Array(audio.length);
  for (let c = 0; c < audio.numberOfChannels; c++) {
    const channel = audio.getChannelData(c);
    for (let i = 0; i < out.length; i++) out[i]! += (channel[i] ?? 0) / audio.numberOfChannels;
  }
  return out;
}

export async function toWav(recording: Blob): Promise<Blob> {
  const context = new OfflineAudioContext(1, 1, DECODE_RATE);
  const decoded = await context.decodeAudioData(await recording.arrayBuffer());
  const samples = resample(mono(decoded), decoded.sampleRate, WHISPER_RATE);
  return new Blob([encodeWav(samples, WHISPER_RATE)], { type: WAV_TYPE });
}
