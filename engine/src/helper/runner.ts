import { type HelperConfig, helperConfig } from "./config.ts";
import { fits, type Schema } from "./guard.ts";

export const REASONS = {
  off: "No helper is set up on your home server.",
  down: "The helper is not running on your home server.",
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
const JSON_ONLY = "Answer with only one JSON object, with no other text. It must fit this JSON schema:";

let answering = true;
const noFormat = new Set<string>();

export function helperAnswering(): boolean {
  return answering;
}

const SLOW_NAMES = new Set(["TimeoutError", "AbortError"]);
const NOT_READY = new Set([429, 502, 503, 504]);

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
    if (!res.ok) throw new HelperError(NOT_READY.has(res.status) ? "down" : "refused", res.status);
    const data: unknown = await res.json().catch(() => undefined);
    answering = true;
    return data;
  } catch (e) {
    const err = failure(e, signal);
    if (err.reason === "down" || err.reason === "slow") answering = false;
    throw err;
  }
}

function request(cfg: HelperConfig, a: Ask, withFormat: boolean): object {
  const body = {
    model: cfg.model,
    messages: [
      { role: "system", content: `${a.system}\n\n${JSON_ONLY}\n${JSON.stringify(a.schema)}` },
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
      if (!(e instanceof HelperError && e.status === 400)) throw e;
      noFormat.add(key);
    }
  }
  return post(cfg, request(cfg, a, false), ms, a.signal);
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

function config(): HelperConfig {
  const cfg = helperConfig();
  if (!cfg) throw new HelperError("off");
  return cfg;
}

export async function ask(a: Ask): Promise<unknown> {
  const cfg = config();
  for (let attempt = 0; attempt < 2; attempt++) {
    const read = readReply(await send(cfg, a, JOB_MS), a.schema);
    if (read) return read.value;
  }
  throw new HelperError("unreadable");
}

export async function warm(): Promise<void> {
  const cfg = config();
  const body = { model: cfg.model, messages: [{ role: "user", content: "Hi" }], max_tokens: 1, stream: false };
  await post(cfg, body, WARM_MS).catch((e: HelperError) => {
    if (e.reason !== "refused") throw e;
  });
}
