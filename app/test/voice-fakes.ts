import { vi } from "vitest";

export const SAID = "Send Northwind the new quote by Friday";

export interface Sent {
  method: string;
  path: string;
  type: string | null;
  body: unknown;
}

export type VoiceAnswer = { status: number; data: unknown } | "offline";

export interface FakeServer {
  ready: boolean;
  voice: VoiceAnswer;
  sent: Sent[];
}

function reply(status: number, data: unknown) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function fakeServer(start: Partial<FakeServer> = {}): FakeServer {
  const server: FakeServer = {
    ready: true,
    voice: { status: 200, data: { text: SAID } },
    sent: [],
    ...start,
  };
  vi.stubGlobal("fetch", async (path: string, init: RequestInit = {}) => {
    const method = init.method ?? "GET";
    const type = new Headers(init.headers).get("Content-Type");
    const body = typeof init.body === "string" ? JSON.parse(init.body) : init.body;
    server.sent.push({ method, path, type, body });
    if (path === "/api/voice" && method === "GET") return reply(200, { ready: server.ready });
    if (path === "/api/voice") {
      if (server.voice === "offline") throw new TypeError("offline");
      return reply(server.voice.status, server.voice.data);
    }
    if (path.startsWith("/api/journal/audio"))
      return reply(200, { path: "journal/2026-12-09.md", audio: "journal/audio/2026-12-09.webm" });
    if (path === "/api/journal") return reply(200, { path: "journal/2026-12-09.md" });
    return reply(404, { error: "Not found" });
  });
  return server;
}

export const recorderCalls = {
  options: [] as unknown[],
  constraints: [] as unknown[],
  noPartial: false,
};

class FakeRecorder extends EventTarget {
  static isTypeSupported(type: string) {
    return type !== "audio/webm;codecs=opus";
  }
  mimeType = "audio/webm";
  state: "inactive" | "recording" | "paused" = "inactive";
  constructor(_stream?: unknown, options?: unknown) {
    super();
    recorderCalls.options.push(options);
  }
  start() {
    this.state = "recording";
  }
  pause() {
    this.state = "paused";
  }
  resume() {
    this.state = "recording";
  }
  requestData() {
    if (recorderCalls.noPartial) return;
    this.dispatchEvent(
      Object.assign(new Event("dataavailable"), {
        data: new Blob(["so far"], { type: "audio/webm" }),
      }),
    );
  }
  stop() {
    const chunk = Object.assign(new Event("dataavailable"), {
      data: new Blob(["webm opus bytes"], { type: "audio/webm" }),
    });
    this.dispatchEvent(chunk);
    this.dispatchEvent(new Event("stop"));
    this.state = "inactive";
  }
}

class FakeAudioContext {
  async decodeAudioData() {
    const samples = new Float32Array(4800).fill(0.25);
    return { sampleRate: 48000, length: 4800, numberOfChannels: 1, getChannelData: () => samples };
  }
}

export function fakeMic(allowed = true) {
  const track = { stop: vi.fn() };
  recorderCalls.options = [];
  recorderCalls.constraints = [];
  recorderCalls.noPartial = false;
  const getUserMedia = allowed
    ? vi.fn(async (constraints: unknown) => {
        recorderCalls.constraints.push(constraints);
        return { getTracks: () => [track] };
      })
    : vi.fn(async () => {
        throw new DOMException("Permission denied", "NotAllowedError");
      });
  vi.stubGlobal("MediaRecorder", FakeRecorder);
  vi.stubGlobal("OfflineAudioContext", FakeAudioContext);
  Object.defineProperty(navigator, "mediaDevices", {
    value: { getUserMedia },
    configurable: true,
  });
  return track;
}

export async function headerOf(body: unknown): Promise<string[]> {
  const bytes = new Uint8Array(await (body as Blob).arrayBuffer());
  function word(at: number) {
    return String.fromCharCode(...bytes.subarray(at, at + 4));
  }
  return [word(0), word(8)];
}
