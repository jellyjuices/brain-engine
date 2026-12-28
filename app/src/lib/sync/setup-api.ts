import { fetchAgent, type LinkedAgent } from "./agent-api.ts";
import { fetchAnswers } from "./answers-api.ts";
import { api, type ApiResult } from "./api.ts";
import { failed, type Loaded } from "./loaded.ts";

export const SETUP_PARTS = ["agent", "intake", "devices"] as const;
export type SetupPart = (typeof SETUP_PARTS)[number];

export interface SetupChoice {
  state: "open" | "done";
  skipped: SetupPart[];
}

export interface SetupRead extends SetupChoice {
  agent: LinkedAgent | null;
  answers: number;
  address?: string;
}

const NEVER_OPENED: SetupChoice = { state: "done", skipped: [] };

export async function fetchSetupChoice(): Promise<Loaded<SetupChoice>> {
  const res = await api<Partial<SetupChoice>>("/api/setup");
  if (!res.ok) {
    const failure = failed(res);
    return failure.kind === "missing" ? { kind: "ready", data: NEVER_OPENED } : failure;
  }
  const { state, skipped = [] } = res.data;
  return { kind: "ready", data: { state: state === "open" ? "open" : "done", skipped } };
}

async function countAnswers(): Promise<number> {
  const read = await fetchAnswers();
  if (read.kind !== "ready") return 0;
  return read.data.reduce((sum, { answers }) => sum + answers.length, 0);
}

async function fetchAddress(): Promise<string | undefined> {
  const res = await api<{ address?: string }>("/api/online");
  return res.ok ? res.data.address : undefined;
}

export async function fetchSetup(): Promise<Loaded<SetupRead>> {
  const [choice, agent, answers, address] = await Promise.all([
    fetchSetupChoice(),
    fetchAgent(),
    countAnswers(),
    fetchAddress(),
  ]);
  if (choice.kind !== "ready") return choice;
  if (agent.kind !== "ready") return agent;
  const linked = agent.data.kind === "none" ? null : agent.data;
  return { kind: "ready", data: { ...choice.data, agent: linked, answers, address } };
}

export function saveSetup({ state, skipped }: SetupChoice): Promise<ApiResult> {
  return api("/api/setup", { method: "PUT", body: { state, skipped } });
}
