import type { PairSymbol } from "@shared/pairing/symbols.ts";
import { copy } from "@/content/index.ts";
import {
  clearIfDeleted,
  forgetDeleted,
  isDeletedDevice,
  noteLinked,
} from "@/lib/lock/device-link.ts";
import { linkStep, setLinkStep, type WaitingStep } from "@/lib/lock/link-state.ts";
import { clearUnlocked } from "@/lib/lock/session.ts";
import { unlock } from "@/lib/lock/unlock.ts";
import { hasVault } from "@/lib/lock/vault.ts";
import { offerHomeTip } from "@/lib/platform/home-tip.ts";
import { thisDevice } from "@/lib/platform/this-device.ts";
import { LOCAL } from "@/lib/storage/keys.ts";
import { api, type ApiResult } from "@/lib/sync/api.ts";
import { renameDevice } from "@/lib/sync/devices-api.ts";

const ASK_MS = 2000;
const CLOCK_SLACK_MS = 2000;

export type CodeProblem = keyof typeof copy.pairing.problems;

export interface LinkFailure {
  message: string;
  wrong?: boolean;
}

interface ClaimMade {
  id: string;
  symbols: PairSymbol[];
  expires_in: number;
}

interface ClaimAnswer {
  state: "waiting" | "approved" | "gone";
}

export async function showLinkPages() {
  if (linkStep()?.at === "waiting") return;
  localStorage.removeItem(LOCAL.unnamedDevice);
  const cleared = clearIfDeleted();
  setLinkStep({ at: "code" });
  clearUnlocked();
  await cleared;
}

function askLinked() {
  return api("/api/unlock", { quiet401: true });
}

function resumeLink() {
  const id = localStorage.getItem(LOCAL.unnamedDevice);
  setLinkStep(id ? { at: "name", id } : null);
}

function waitForApproval({ id, symbols, expires_in }: ClaimMade, sent: number) {
  const step: WaitingStep = { at: "waiting", id, symbols, ends: sent + expires_in * 1000 };
  localStorage.setItem(LOCAL.approvalWait, JSON.stringify(step));
  setLinkStep(step);
}

function approvalStateOf(res: ApiResult<ClaimAnswer>, ends: number): ClaimAnswer["state"] {
  if (res.ok) return res.data.state;
  return Date.now() > ends ? "gone" : "waiting";
}

export async function checkApproval() {
  const step = linkStep();
  if (step?.at !== "waiting") return;
  const res = await api<ClaimAnswer>("/api/pair/claim", { quiet401: true });
  const state = approvalStateOf(res, step.ends);
  if (state === "waiting" || linkStep() !== step) return;
  localStorage.removeItem(LOCAL.approvalWait);
  if (state === "gone") {
    const isEarly = Date.now() < step.ends - CLOCK_SLACK_MS;
    return setLinkStep({ at: isEarly ? "refused" : "timedOut" });
  }
  localStorage.setItem(LOCAL.unnamedDevice, step.id);
  noteLinked();
  resumeLink();
}

export async function openLink(code: string | null) {
  if (code) return setLinkStep({ at: "code", code });
  const kept = localStorage.getItem(LOCAL.approvalWait);
  if (kept) return setLinkStep(JSON.parse(kept) as WaitingStep);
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
  const sent = Date.now();
  const res = await api<ClaimMade>("/api/pair", {
    body: { code, ...thisDevice() },
    quiet401: true,
  });
  if (!res.ok) return codeProblem(res);
  waitForApproval(res.data, sent);
  return null;
}

export function nameProblem(res: ApiResult & { ok: false }): string {
  if (res.offline) return copy.pairing.nameOffline;
  return res.status === 400 ? copy.pairing.nameTooLong : copy.pairing.nameNotSaved;
}

export async function finishLink(name: string, password: string): Promise<LinkFailure | null> {
  const step = linkStep();
  if (step?.at !== "name") return null;
  const result = await unlock(password);
  if (!result.ok) return result;
  const named = await renameDevice(step.id, name);
  if (!named.ok) return { message: nameProblem(named) };
  if (linkStep()?.at !== "name") return { message: copy.pairing.nameNotSaved };
  localStorage.removeItem(LOCAL.unnamedDevice);
  offerHomeTip();
  setLinkStep({ at: "done", name });
  return null;
}
