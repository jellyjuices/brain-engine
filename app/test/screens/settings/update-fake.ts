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

function answerOf(answer: Answer): Promise<Response> {
  if (answer === "away") return Promise.reject(new TypeError("offline"));
  return Promise.resolve("error" in answer ? reply(answer.status, answer) : reply(200, answer));
}

export function fakeUpdates(first: Answer, posts: Record<string, Answer> = {}) {
  let now = first;
  const sent: { path: string; body?: unknown }[] = [];
  let reads = 0;
  vi.stubGlobal("fetch", (path: string, init?: RequestInit) => {
    if (init?.method !== "POST") {
      if (path !== "/api/update") return Promise.resolve(reply(404));
      reads += 1;
      return answerOf(now);
    }
    sent.push({ path, ...(init.body ? { body: JSON.parse(String(init.body)) } : {}) });
    return answerOf(posts[path] ?? { status: 404, error: "No route" });
  });
  return {
    sent,
    reads: () => reads,
    answerNext: (next: Answer) => {
      now = next;
    },
  };
}
