import type { HelperState } from "../../shared/groups/index.ts";
import { AI_OFF, aiOn } from "../core/privacy.ts";
import { type HelperConfig, helperConfig } from "./config.ts";
import { fits, type Schema } from "./guard.ts";

export const REASONS = {
  off: "No helper is set up on your home server.",
  aiOff: AI_OFF,
  down: "The helper is not running on your home server.",
  busy: "The helper is busy, or its model is not loaded.",
  token: "The helper needs a valid token. Run setup again on your home server.",
  model: "The helper does not know the model name. Run setup again on your home server.",
  slow: "The helper took too long to answer.",
  unreadable: "The helper's answer could not be read.",
  refused: "The helper could not answer.",
  stopped: "Stopped.",
  gone: "The answer is gone.",
  skipped: "You set this lens to skip.",
} as const;

export type Reason = keyof typeof REASONS;

export class HelperError extends Error {
  readonly reason: Reason;
  readonly status?: number;

  constructor(reason: Reason, status?: number) {
    super(REASONS[reason]);
    this.reason = reason;
    this.status = status;
  }

  get waits(): boolean {
    return this.reason === "down" || this.reason === "busy" || this.reason === "aiOff";
  }
}

export interface Ask {
  kind: string;
  system: string;
  user: string;
  schema: Schema;
  maxTokens: number;
  temperature: number;
  signal?: AbortSignal;
}

const CHAT = "/v1/chat/completions";
const WARM_MS = 90_000;
const JOB_MS = 180_000;

const FAILED_STATES = new Map<Reason, HelperState>([
  ["down", "not answering"],
  ["busy", "busy"],
  ["slow", "busy"],
]);

let lastState: HelperState = "on";
const noFormat = new Set<string>();

export const helperState = (): HelperState => (helperConfig() ? lastState : "off");

const SLOW_NAMES = new Set(["TimeoutError", "AbortError"]);
const STATUS_REASONS = new Map<number, Reason>([
  [401, "token"],
  [429, "busy"],
  [503, "busy"],
]);
const NO_MODEL = "model_not_found";

async function refusal(res: Response): Promise<HelperError> {
  const known = STATUS_REASONS.get(res.status);
  if (known) return new HelperError(known, res.status);
  const body = (await res.json().catch(() => undefined)) as { error?: { code?: unknown } } | undefined;
  return new HelperError(body?.error?.code === NO_MODEL ? "model" : "refused", res.status);
}

function fetchFailure(e: unknown): HelperError {
  const err = (e ?? {}) as Error;
  if (SLOW_NAMES.has(err.name)) return new HelperError("slow");
  const code = (err.cause as { code?: unknown } | undefined)?.code;
  return new HelperError(typeof code === "string" ? "down" : "refused");
}

function failure(e: unknown, signal?: AbortSignal): HelperError {
  if (e instanceof HelperError) return e;
  if (signal?.aborted) return new HelperError("stopped");
  return fetchFailure(e);
}

async function post(cfg: HelperConfig, body: object, ms: number, signal?: AbortSignal): Promise<unknown> {
  const timeout = AbortSignal.timeout(ms);
  try {
    const res = await fetch(`${cfg.url}${CHAT}`, {
      method: "POST",
      headers: cfg.token ? { "Content-Type": "application/json", Authorization: `Bearer ${cfg.token}` } : { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      redirect: "error",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!res.ok) throw await refusal(res);
    const data: unknown = await res.json().catch(() => undefined);
    return data;
  } catch (e) {
    throw failure(e, signal);
  }
}

function request(cfg: HelperConfig, a: Ask, withFormat: boolean): object {
  const body = {
    model: cfg.model,
    messages: [
      { role: "system", content: a.system },
      { role: "user", content: a.user },
    ],
    max_tokens: a.maxTokens,
    temperature: a.temperature,
    stream: false,
    reasoning_effort: "none",
  };
  return withFormat ? { ...body, response_format: { type: "json_schema", json_schema: { name: a.kind, strict: true, schema: a.schema } } } : body;
}

async function send(cfg: HelperConfig, a: Ask, ms: number): Promise<unknown> {
  const key = `${cfg.url} ${cfg.model}`;
  if (!noFormat.has(key)) {
    try {
      return await post(cfg, request(cfg, a, true), ms, a.signal);
    } catch (e) {
      if (!(e instanceof HelperError && e.reason === "refused" && e.status === 400)) throw e;
    }
  }
  const reply = await post(cfg, request(cfg, a, false), ms, a.signal);
  noFormat.add(key);
  return reply;
}

async function sendToHelper(cfg: HelperConfig, a: Ask, ms: number): Promise<unknown> {
  try {
    const reply = await send(cfg, a, ms);
    lastState = "on";
    return reply;
  } catch (e) {
    lastState = FAILED_STATES.get((e as HelperError).reason) ?? lastState;
    throw e;
  }
}

interface Choice {
  finish_reason?: string;
  message?: { content?: unknown };
}

function readReply(reply: unknown, schema: Schema): { value: unknown } | undefined {
  const choice = (reply as { choices?: Choice[] } | undefined)?.choices?.[0];
  if (!choice || choice.finish_reason !== "stop") return undefined;
  const content = choice.message?.content;
  if (typeof content !== "string") return undefined;
  try {
    const value: unknown = JSON.parse(content.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));
    return fits(value, schema) ? { value } : undefined;
  } catch {
    return undefined;
  }
}

export const whyOff = (): "off" | "aiOff" => (aiOn() ? "off" : "aiOff");

function config(kind: string): HelperConfig {
  const cfg = helperConfig(kind);
  if (!cfg) throw new HelperError(whyOff());
  return cfg;
}

export async function ask(a: Ask): Promise<unknown> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const read = readReply(await sendToHelper(config(a.kind), a, JOB_MS), a.schema);
    if (read) return read.value;
  }
  throw new HelperError("unreadable");
}

const WARM: Ask = {
  kind: "intake_summary",
  system: "Answer with JSON only.",
  user: "Hi",
  schema: { type: "object", properties: { ok: { type: "boolean" } }, required: ["ok"], additionalProperties: false },
  maxTokens: 1,
  temperature: 0,
};

export async function warm(): Promise<void> {
  await sendToHelper(config(WARM.kind), WARM, WARM_MS).catch((e: HelperError) => {
    if (e.reason !== "refused") throw e;
  });
}

const CHECK: Ask = { ...WARM, kind: "model_check", system: 'Answer with JSON only, exactly like this: {"ok": true}', maxTokens: 1000 };

export async function checkModel(cfg: HelperConfig): Promise<void> {
  if (!readReply(await send(cfg, CHECK, WARM_MS), CHECK.schema)) throw new HelperError("unreadable");
  lastState = "on";
}
