export interface Recording {
  stop: () => Promise<Blob>;
  pause: () => void;
  resume: () => void;
  level: () => number;
  swing: () => number;
  type: string;
}

export function canRecord(): boolean {
  return typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
}

export async function startRecording(): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  recorder.addEventListener("dataavailable", (e) => chunks.push(e.data));
  recorder.start();
  let state: "recording" | "paused" | "inactive" = "recording";
  let audioContext: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  if (typeof AudioContext !== "undefined") {
    audioContext = new AudioContext();
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 512;
    audioContext.createMediaStreamSource(stream).connect(analyser);
  }
  const data = new Uint8Array(512);
  function level(): number {
    if (typeof AudioContext === "undefined") return 0;
    if (state !== "recording") return 0;
    if (!analyser) return 0;
    analyser.getByteTimeDomainData(data);
    let sum = 0;
    for (const v of data) sum += ((v - 128) / 128) ** 2;
    return Math.min(1, Math.sqrt(sum / data.length) * 4);
  }
  function swing(): number {
    if (typeof AudioContext === "undefined") return 0;
    if (state !== "recording") return 0;
    if (!analyser) return 0;
    analyser.getByteTimeDomainData(data);
    let strongest = 0;
    for (const v of data) {
      const sample = (v - 128) / 128;
      if (Math.abs(sample) > Math.abs(strongest)) strongest = sample;
    }
    return Math.max(-1, Math.min(1, strongest * 4));
  }
  function pause() {
    if (state !== "recording") return;
    if (typeof recorder.pause === "function") recorder.pause();
    state = "paused";
  }
  function resume() {
    if (state !== "paused") return;
    recorder.resume();
    state = "recording";
  }
  function stop() {
    return new Promise<Blob>((resolve) => {
      recorder.addEventListener(
        "stop",
        () => {
          stream.getTracks().forEach((track) => track.stop());
          void audioContext?.close();
          resolve(new Blob(chunks, { type: recorder.mimeType }));
        },
        { once: true },
      );
      recorder.stop();
    });
  }
  return { stop, pause, resume, level, swing, type: recorder.mimeType };
}
