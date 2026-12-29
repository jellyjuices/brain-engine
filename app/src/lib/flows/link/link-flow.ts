import { copy } from "@/content/index.ts";
import {
  clearIfDeleted,
  forgetDeleted,
  isDeletedDevice,
  noteLinked,
} from "@/lib/lock/device-link.ts";
import { linkStep, setLinkStep } from "@/lib/lock/link-state.ts";
import { clearUnlocked } from "@/lib/lock/session.ts";
import { unlock } from "@/lib/lock/unlock.ts";
import { hasVault } from "@/lib/lock/vault.ts";
import { offerHomeTip } from "@/lib/platform/home-tip.ts";
import { thisDevice } from "@/lib/platform/this-device.ts";
import { LOCAL } from "@/lib/storage/keys.ts";
import { api, type ApiResult } from "@/lib/sync/api.ts";

const ASK_MS = 2000;

export type CodeProblem = keyof typeof copy.pairing.problems;

export interface LinkFailure {
  message: string;
  wrong?: boolean;
}

export function showLinkPages() {
  localStorage.removeItem(LOCAL.unnamedDevice);
  const cleared = clearIfDeleted();
  setLinkStep({ at: "code" });
  clearUnlocked();
  return cleared;
}

function askLinked() {
  return api("/api/unlock", { quiet401: true });
}

function resumeLink() {
  const id = localStorage.getItem(LOCAL.unnamedDevice);
  setLinkStep(id ? { at: "name", id } : null);
}

export async function openLink(code: string | null) {
  if (code) return setLinkStep({ at: "code", code });
  if (isDeletedDevice()) return showLinkPages();
  resumeLink();
  if (linkStep()) return;
  setLinkStep({ at: "asking" });
  const asked = askLinked();
  if (!(await hasVault().catch(() => true)))
    await Promise.race([asked, new Promise((resolve) => setTimeout(resolve, ASK_MS))]);
  if (linkStep()?.at === "asking") setLinkStep(null);
}

function codeProblem(res: ApiResult & { ok: false }): CodeProblem {
  if (res.offline) return "offline";
  if (res.status === 429) return "wrong";
  if (res.status !== 400) return "failed";
  return res.data?.code === "expired" ? "expired" : "wrong";
}

export async function sendLinkCode(code: string): Promise<CodeProblem | null> {
  const asked = await askLinked();
  if (asked.ok) {
    forgetDeleted();
    resumeLink();
    return null;
  }
  if (asked.offline || asked.status !== 401) return codeProblem(asked);
  const res = await api<{ id: string }>("/api/pair", {
    body: { code, type: thisDevice().type },
    quiet401: true,
  });
  if (!res.ok) return codeProblem(res);
  noteLinked();
  localStorage.setItem(LOCAL.unnamedDevice, res.data.id);
  resumeLink();
  return null;
}

function sendName(id: string, name: string) {
  return api(`/api/devices/${id}`, { method: "PATCH", body: { name }, quiet401: true });
}

export function nameProblem(res: ApiResult & { ok: false }): string {
  if (res.offline) return copy.pairing.nameOffline;
  return res.status === 400 ? copy.pairing.nameTooLong : copy.pairing.nameNotSaved;
}

async function sendFirstName(id: string, name: string): Promise<LinkFailure | null> {
  const res = await sendName(id, name);
  const hasNameAlready = !res.ok && !res.offline && res.status === 401;
  if (!res.ok && !hasNameAlready) return { message: nameProblem(res) };
  if (linkStep()?.at !== "name") return { message: copy.pairing.nameNotSaved };
  localStorage.removeItem(LOCAL.unnamedDevice);
  setLinkStep({ at: "name", id, sent: res.ok ? name : "" });
  return null;
}

export async function finishLink(name: string, password: string): Promise<LinkFailure | null> {
  const step = linkStep();
  if (step?.at !== "name") return null;
  const failure = step.sent === undefined ? await sendFirstName(step.id, name) : null;
  if (failure) return failure;
  const result = await unlock(password);
  if (!result.ok) return result;
  const now = linkStep();
  if (now?.at === "name" && now.sent !== name) await sendName(now.id, name);
  offerHomeTip();
  setLinkStep({ at: "done", name });
  return null;
}
