import { copy } from "@/content/index.ts";
import { api, type ApiResult } from "./api.ts";
import { failed, type Loaded } from "./loaded.ts";

export type AppKind = "claude" | "other";

export interface LinkedAgent {
  kind: "local" | AppKind;
  name: string;
}

export type AgentRead = (LinkedAgent | { kind: "none"; name: null }) & {
  has_token: boolean;
  last_call: string | null;
};

export type AgentView = AgentRead & { aiOff: boolean };

export interface FoundModel {
  name: string;
  from: string;
  url: string;
}

interface ClaudeFile {
  name: string;
  type: string;
  file: string;
}

const AI_OFF = "aiOff";
const CALL_POLL_MS = 2000;
const CALL_POLLS = 60;

export async function fetchAgent(): Promise<Loaded<AgentRead>> {
  const res = await api<AgentRead>("/api/agent");
  return res.ok ? { kind: "ready", data: res.data } : failed(res);
}

export async function fetchAgentView(): Promise<Loaded<AgentView>> {
  const [agent, privacy] = await Promise.all([fetchAgent(), api<{ ai?: boolean }>("/api/privacy")]);
  if (agent.kind !== "ready") return agent;
  return { kind: "ready", data: { ...agent.data, aiOff: privacy.ok && privacy.data.ai === false } };
}

export async function fetchModels(): Promise<Loaded<FoundModel[]>> {
  const res = await api<{ models?: FoundModel[] }>("/api/models");
  return res.ok ? { kind: "ready", data: res.data.models ?? [] } : failed(res);
}

export function linkModel({ url, name }: FoundModel): Promise<ApiResult<LinkedAgent>> {
  return api("/api/agent", { method: "PUT", body: { kind: "local", url, model: name } });
}

export function linkApp(kind: AppKind): Promise<ApiResult<LinkedAgent>> {
  return api("/api/agent", { method: "PUT", body: { kind } });
}

export function makeAgentToken(): Promise<ApiResult<{ token: string }>> {
  return api("/api/agent-token", { method: "POST" });
}

export function fetchClaudeFile(): Promise<ApiResult<ClaudeFile>> {
  return api("/api/agent/claude-file");
}

export function isSameModel(one: FoundModel, other?: FoundModel): boolean {
  return one.name === other?.name && one.url === other.url;
}

export function failureText(res: { offline: true } | { offline: false; error: string }): string {
  return res.offline ? copy.common.noServer : res.error;
}

export function modelIsSilent(res: ApiResult): boolean {
  const reason = res.ok || res.offline ? undefined : res.data?.reason;
  return !!reason && reason !== AI_OFF;
}

function isNewer(call: string | null, before: string | null): boolean {
  return call !== null && (before === null || call > before);
}

export async function waitForCall(
  before: string | null,
  signal: AbortSignal,
): Promise<"called" | "silent" | "offline"> {
  let answer: Loaded<AgentRead> = { kind: "loading" };
  for (let left = CALL_POLLS; left > 0 && !signal.aborted; left -= 1) {
    answer = await fetchAgent();
    if (answer.kind === "ready" && isNewer(answer.data.last_call, before)) return "called";
    await new Promise((done) => setTimeout(done, CALL_POLL_MS));
  }
  return answer.kind === "offline" ? "offline" : "silent";
}
