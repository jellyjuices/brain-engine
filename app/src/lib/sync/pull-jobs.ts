import { onLock } from "@/lib/lock/vault.ts";
import { api } from "./api.ts";

export interface PullJob {
  id: string;
  kind: string;
  url: string;
  state: "waiting" | "working" | "done" | "failed";
  reason?: string;
  finished?: string;
}

const none: ReadonlyMap<string, PullJob> = new Map();
let byUrl = none;
let asked = false;
const listeners = new Set<() => void>();

function publish(next: ReadonlyMap<string, PullJob>) {
  byUrl = next;
  listeners.forEach((fn) => fn());
}

export function onPullJobsChange(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function pullJobs(): ReadonlyMap<string, PullJob> {
  return byUrl;
}

export function resetPullJobs() {
  asked = false;
  publish(none);
}
onLock(resetPullJobs);

function isPull(job: unknown): job is PullJob {
  const j = job as Partial<PullJob> | null;
  return !!j && j.kind === "pull" && typeof j.url === "string" && typeof j.id === "string";
}

export async function loadPullJobs(): Promise<void> {
  asked = true;
  const res = await api<{ jobs?: unknown }>("/api/jobs");
  if (!res.ok || !Array.isArray(res.data.jobs)) return;
  const next = new Map<string, PullJob>();
  for (const job of res.data.jobs.filter(isPull)) if (!next.has(job.url)) next.set(job.url, job);
  publish(next);
}

export function loadPullJobsOnce(): void {
  if (!asked) void loadPullJobs();
}
