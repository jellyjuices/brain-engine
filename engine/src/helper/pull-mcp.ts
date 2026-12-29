import { accessToken } from "../plugins/oauth-token.ts";
import type { Reach } from "./pull-tools.ts";

const OUTSIDE_MS = 30_000;
const MAX_TEXT = 20_000;
const PROTOCOL = "2025-06-18";

export class PullError extends Error {}

interface RpcMessage {
  id?: number;
  result?: { content?: { type?: string; text?: unknown }[]; isError?: boolean };
  error?: unknown;
}

interface Reply {
  message?: RpcMessage;
  session?: string;
}

const unreadable = (reach: Reach) => new PullError(`${reach.label} could not read that link.`);

type Signed = Reach & { token: string };

function headers(reach: Signed, session?: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    Authorization: `Bearer ${reach.token}`,
    "MCP-Protocol-Version": PROTOCOL,
    ...(session && { "Mcp-Session-Id": session }),
  };
}

function fromStream(text: string, id: number): RpcMessage | undefined {
  for (const line of text.split("\n")) {
    if (!line.startsWith("data:")) continue;
    try {
      const msg = JSON.parse(line.slice(5)) as RpcMessage;
      if (msg.id === id) return msg;
    } catch {
      continue;
    }
  }
  return undefined;
}

async function messageOf(res: Response, id: number): Promise<RpcMessage | undefined> {
  const text = await res.text();
  if ((res.headers.get("content-type") ?? "").includes("text/event-stream")) return fromStream(text, id);
  try {
    return JSON.parse(text) as RpcMessage;
  } catch {
    return undefined;
  }
}

async function rpc(reach: Signed, body: { method: string; id?: number; params?: object }, signal: AbortSignal, session?: string): Promise<Reply> {
  const res = await fetch(reach.server, { method: "POST", headers: headers(reach, session), body: JSON.stringify({ jsonrpc: "2.0", ...body }), redirect: "error", signal });
  if (res.status === 401 || res.status === 403) throw new PullError(`${reach.label} did not take the token.`);
  if (!res.ok) throw unreadable(reach);
  const next = res.headers.get("mcp-session-id") ?? session;
  if (body.id === undefined) return { session: next };
  const message = await messageOf(res, body.id);
  if (!message || message.error) throw unreadable(reach);
  return { message, session: next };
}

function textOf(reach: Reach, message: RpcMessage | undefined): string {
  const result = message?.result;
  if (!result || result.isError) throw unreadable(reach);
  const text = (result.content ?? [])
    .flatMap((c) => (c.type === "text" && typeof c.text === "string" ? [c.text] : []))
    .join("\n")
    .trim();
  if (!text) throw new PullError(`${reach.label} sent nothing to read.`);
  return text.slice(0, MAX_TEXT);
}

function failure(reach: Reach, e: unknown, timeout: AbortSignal): PullError {
  if (e instanceof PullError) return e;
  if (timeout.aborted) return new PullError(`${reach.label} took too long to answer.`);
  return new PullError(`${reach.label} could not be reached.`);
}

const INIT = { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: "brain-helper", version: "1" } };

async function signed(reach: Reach): Promise<Signed> {
  const token = await accessToken(reach.plugin);
  if (!token) throw new PullError(`Connect ${reach.label} again in Settings.`);
  return { ...reach, token };
}

export async function readLink(reach: Reach, signal?: AbortSignal, ms = OUTSIDE_MS): Promise<string> {
  const timeout = AbortSignal.timeout(ms);
  const both = signal ? AbortSignal.any([signal, timeout]) : timeout;
  try {
    const to = await signed(reach);
    const { session } = await rpc(to, { id: 1, method: "initialize", params: INIT }, both);
    await rpc(to, { method: "notifications/initialized" }, both, session);
    const { message } = await rpc(to, { id: 2, method: "tools/call", params: reach.call }, both, session);
    return textOf(reach, message);
  } catch (e) {
    throw failure(reach, e, timeout);
  }
}
