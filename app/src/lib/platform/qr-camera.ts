export type CameraProblem = "denied" | "none";

export interface QrWatch {
  onText: (text: string) => boolean;
  onProblem: (problem: CameraProblem | "unread") => void;
}

type ReadQr = (image: ImageData) => string;

const LOOK_MS = 150;
const FRAME_PX = 600;

export function canScan(): boolean {
  return !!navigator.mediaDevices?.getUserMedia;
}

function problemOf(error: unknown): CameraProblem {
  const name = error instanceof DOMException ? error.name : "";
  return name === "NotAllowedError" || name === "SecurityError" ? "denied" : "none";
}

function frameOf(video: HTMLVideoElement, canvas: HTMLCanvasElement): ImageData | null {
  const side = Math.min(video.videoWidth, video.videoHeight);
  if (!side) return null;
  const size = Math.min(side, FRAME_PX);
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  const left = (video.videoWidth - side) / 2;
  const top = (video.videoHeight - side) / 2;
  context.drawImage(video, left, top, side, side, 0, 0, size, size);
  return context.getImageData(0, 0, size, size);
}

function textIn(frame: ImageData, read: ReadQr): string | null {
  try {
    return read(frame);
  } catch {
    return null;
  }
}

export function watchForQr(video: HTMLVideoElement, { onText, onProblem }: QrWatch): () => void {
  const canvas = document.createElement("canvas");
  let stream: MediaStream | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let turn = 0;

  function pause() {
    turn += 1;
    clearTimeout(timer);
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    video.srcObject = null;
  }

  function look(read: ReadQr) {
    const frame = frameOf(video, canvas);
    const text = frame && textIn(frame, read);
    if (text && onText(text)) return pause();
    timer = setTimeout(look, LOOK_MS, read);
  }

  async function start() {
    const mine = ++turn;
    const reader = await import("qr/decode.js").catch(() => null);
    if (mine !== turn) return;
    if (!reader) return onProblem("unread");
    try {
      const opened = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      if (mine !== turn) return opened.getTracks().forEach((track) => track.stop());
      stream = opened;
      video.srcObject = opened;
      look(reader.decodeQR);
    } catch (error) {
      if (mine === turn) onProblem(problemOf(error));
    }
  }

  function onVisibility() {
    pause();
    if (document.visibilityState === "visible") void start();
  }

  document.addEventListener("visibilitychange", onVisibility);
  void start();
  return () => {
    document.removeEventListener("visibilitychange", onVisibility);
    pause();
  };
}
