import { keepAiChoice } from "@/lib/platform/ai-choice.ts";
import { fetchAgent, type LinkedAgent } from "./agent-api.ts";
import { api, type ApiResult } from "./api.ts";
import { failed, type Loaded } from "./loaded.ts";

export interface Privacy {
  ai: boolean;
  words: string[];
}

export interface PrivacyView {
  ai: boolean;
  agent: LinkedAgent | null;
}

function keep(data: Partial<Privacy>): boolean {
  if (typeof data.ai !== "boolean") return false;
  keepAiChoice(data.ai);
  return true;
}

export async function fetchPrivacy(): Promise<Loaded<Privacy>> {
  const res = await api<Privacy>("/api/privacy");
  if (!res.ok) return failed(res);
  return keep(res.data) ? { kind: "ready", data: res.data } : { kind: "error" };
}

export async function fetchPrivacyView(): Promise<Loaded<PrivacyView>> {
  const [privacy, agent] = await Promise.all([fetchPrivacy(), fetchAgent()]);
  if (privacy.kind !== "ready") return privacy;
  if (agent.kind !== "ready") return agent;
  const linked = agent.data.kind === "none" ? null : agent.data;
  return { kind: "ready", data: { ai: privacy.data.ai, agent: linked } };
}

export async function saveAi(ai: boolean): Promise<ApiResult<Privacy>> {
  const res = await api<Privacy>("/api/privacy", { method: "PUT", body: { ai } });
  if (res.ok) keep(res.data);
  return res;
}
