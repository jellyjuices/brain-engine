import type { copy } from "@/content/index.ts";
import { keepAiChoice } from "@/lib/platform/ai-choice.ts";
import { fetchAgent, type AgentView, type LinkedAgent } from "./agent-api.ts";
import { api, type ApiResult } from "./api.ts";
import { failed, type Loaded } from "./loaded.ts";
import { keepPrivateWords } from "./private-words.ts";

export interface Privacy {
  ai: boolean;
  words: string[];
  broken?: true;
}

export interface PrivacyView {
  ai: boolean;
  agent: LinkedAgent | null;
}

export type WriteLevel = keyof typeof copy.privacy.intake.levels;

export interface IntakeLevel {
  part: keyof typeof copy.privacy.intake.parts;
  level: WriteLevel;
}

interface IntakeRead {
  parts?: IntakeLevel[];
}

export async function fetchIntakeLevels(): Promise<Loaded<IntakeLevel[]>> {
  const res = await api<IntakeRead>("/api/intake/privacy");
  if (!res.ok) return failed(res);
  return res.data.parts ? { kind: "ready", data: res.data.parts } : { kind: "error" };
}

export function saveIntakeLevel({ part, level }: IntakeLevel): Promise<ApiResult<IntakeRead>> {
  return api("/api/intake/privacy", { method: "PUT", body: { part, level } });
}

async function keep({ ai, words, broken }: Partial<Privacy>): Promise<boolean> {
  if (typeof ai !== "boolean") return false;
  keepAiChoice(ai);
  if (Array.isArray(words) && !broken) await keepPrivateWords(words).catch(() => undefined);
  return true;
}

export async function fetchPrivacy(): Promise<Loaded<Privacy>> {
  const res = await api<Privacy>("/api/privacy");
  if (!res.ok) return failed(res);
  return (await keep(res.data)) ? { kind: "ready", data: res.data } : { kind: "error" };
}

export async function fetchPrivacyView(): Promise<Loaded<PrivacyView>> {
  const [privacy, agent] = await Promise.all([fetchPrivacy(), fetchAgent()]);
  if (privacy.kind !== "ready") return privacy;
  if (agent.kind !== "ready") return agent;
  const linked = agent.data.kind === "none" ? null : agent.data;
  return { kind: "ready", data: { ai: privacy.data.ai, agent: linked } };
}

export async function fetchAgentView(): Promise<Loaded<AgentView>> {
  const [agent, privacy] = await Promise.all([fetchAgent(), fetchPrivacy()]);
  if (agent.kind !== "ready") return agent;
  const aiOff = privacy.kind === "ready" && !privacy.data.ai;
  return { kind: "ready", data: { ...agent.data, aiOff } };
}

export async function saveAi(ai: boolean): Promise<ApiResult<Privacy>> {
  const res = await api<Privacy>("/api/privacy", { method: "PUT", body: { ai } });
  if (res.ok) await keep(res.data);
  return res;
}
