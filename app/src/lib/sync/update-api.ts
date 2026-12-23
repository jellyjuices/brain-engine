import { copy } from "@/content/index.ts";
import { LOCAL } from "@/lib/storage/keys.ts";
import { api, type ApiResult } from "./api.ts";
import { failed, type Loaded } from "./loaded.ts";

export const UPDATE_STEPS = ["download", "install", "migrate", "restart", "check", "app"] as const;
export type UpdateStep = (typeof UPDATE_STEPS)[number];

export interface UpdateRun {
  to: string;
  step: UpdateStep;
  state: "running" | "done" | "failed" | "appFailed";
  reason?: string;
  finished?: string;
}

export interface UpdateStatus {
  current: string;
  latest?: string;
  notes?: string;
  checked?: string;
  checkFailed?: true;
  ready: boolean;
  source: "release" | "git";
  run?: UpdateRun;
}

export interface UpdateRead {
  status: UpdateStatus;
  at: string;
}

export interface UpdateSent {
  loaded: Loaded<UpdateRead>;
  problem?: string;
}

type Refused = Exclude<ApiResult, { ok: true }>;

function isStatus(data: unknown): data is UpdateStatus {
  const status = data as Partial<UpdateStatus> | null | undefined;
  return (
    typeof status?.current === "string" &&
    typeof status.ready === "boolean" &&
    (status.source === "release" || status.source === "git")
  );
}

function keptRun(): UpdateRead | undefined {
  try {
    const kept = JSON.parse(localStorage.getItem(LOCAL.updateRun) ?? "null") as UpdateRead | null;
    return isStatus(kept?.status) ? (kept ?? undefined) : undefined;
  } catch {
    return undefined;
  }
}

function keep(status: UpdateStatus): Loaded<UpdateRead> {
  const read = { status, at: new Date().toISOString() };
  if (status.run?.state === "running") localStorage.setItem(LOCAL.updateRun, JSON.stringify(read));
  else localStorage.removeItem(LOCAL.updateRun);
  return { kind: "ready", data: read };
}

export async function fetchUpdate(): Promise<Loaded<UpdateRead>> {
  const res = await api("/api/update");
  if (res.ok && isStatus(res.data)) return keep(res.data);
  const kept = keptRun();
  if (kept) return { kind: "ready", data: kept };
  return res.ok ? { kind: "error" } : failed(res);
}

async function send(
  path: string,
  problemOf: (res: Refused) => string,
  body?: unknown,
): Promise<UpdateSent> {
  const res = await api(path, { method: "POST", body });
  if (res.ok && isStatus(res.data)) return { loaded: keep(res.data) };
  const loaded = await fetchUpdate();
  return res.ok ? { loaded } : { loaded, problem: problemOf(res) };
}

function checkProblem(res: Refused): string {
  const noAddress = !res.offline && res.status === 409;
  return noAddress ? copy.settings.noUpdateAddress : copy.settings.checkFailed;
}

function startProblem(res: Refused): string {
  return res.offline ? copy.settings.updateNotSent : res.error;
}

export function checkForUpdate(): Promise<UpdateSent> {
  return send("/api/update/check", checkProblem);
}

export function startUpdate(version: string): Promise<UpdateSent> {
  return send("/api/update", startProblem, { version });
}

export function retryAppUpdate(): Promise<UpdateSent> {
  return send("/api/update/app", startProblem);
}
