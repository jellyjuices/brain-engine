import { vi } from "vitest";
import type { UpdateRun, UpdateStatus } from "@/lib/sync/update-api.ts";
import { reply } from "../../shell/shell-setup.tsx";

export const OLD = "0.9.0";
export const NEW = "9.154.0";
const NOTES = "- Find opens faster when you have many notes.";

export const READY: Partial<UpdateStatus> = { latest: NEW, notes: NOTES, ready: true };
export const ON_NEW: Partial<UpdateStatus> = { ...READY, current: NEW, ready: false };

export function status(over: Partial<UpdateStatus> = {}): UpdateStatus {
  return { current: OLD, latest: OLD, ready: false, source: "release", ...over };
}

export function run(over: Partial<UpdateRun> = {}): UpdateRun {
  return { to: NEW, step: "download", state: "running", ...over };
}

export type Answer = UpdateStatus | "away" | { status: number; error: string };

function isRefusal(answer: object): answer is { status: number; error: string } {
  return "error" in answer;
}

function answerOf(answer: Answer | object): Promise<Response> {
  if (answer === "away") return Promise.reject(new TypeError("offline"));
  const refused = typeof answer === "object" && isRefusal(answer);
  return Promise.resolve(refused ? reply(answer.status, answer) : reply(200, answer));
}

export const STORAGE = { recordings: 640_000_000, files: 210_000_000, notes: 38_000_000 };

export function fakeUpdates(
  first: Answer,
  posts: Record<string, Answer | object> = {},
  gets: Record<string, object> = {},
) {
  let now = first;
  const sent: { path: string; body?: unknown }[] = [];
  let reads = 0;
  function read(path: string): Promise<Response> {
    if (now !== "away" && gets[path]) return answerOf(gets[path]);
    if (path !== "/api/update") return Promise.resolve(reply(404));
    reads += 1;
    return answerOf(now);
  }
  function keep(path: string, answer: Answer | object): void {
    const good = answer !== "away" && !isRefusal(answer);
    if (good && path.startsWith("/api/update")) now = answer as UpdateStatus;
  }
  function post(path: string, body: BodyInit | null | undefined): Promise<Response> {
    sent.push({ path, ...(body ? { body: JSON.parse(String(body)) } : {}) });
    const answer = posts[path] ?? { status: 404, error: "No route" };
    keep(path, answer);
    return answerOf(answer);
  }
  vi.stubGlobal("fetch", (path: string, init?: RequestInit) =>
    init?.method === "POST" ? post(path, init.body) : read(path),
  );
  return {
    sent,
    reads: () => reads,
    answerNext: (next: Answer) => {
      now = next;
    },
  };
}
