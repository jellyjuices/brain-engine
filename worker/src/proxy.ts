import type { Env } from "./auth.ts";
import { json } from "./headers.ts";

export interface WaitLimits {
  readonly homeServerMs: number;
  readonly voiceMs: number;
}

export const WAIT_LIMITS: WaitLimits = { homeServerMs: 8000, voiceMs: 60000 };

const VOICE_PATH = "/api/voice";
const TUNNEL_DOWN = new Set([502, 503, 504, 530]);

function waitLimitMs(request: Request, pathname: string, limits: WaitLimits): number {
  return request.method === "POST" && pathname === VOICE_PATH
    ? limits.voiceMs
    : limits.homeServerMs;
}

function offline() {
  return json({ error: "Your home server is offline", offline: true }, 503);
}

function forwardHeaders(request: Request, env: Env): Headers {
  const headers = new Headers();
  const type = request.headers.get("Content-Type");
  if (type) headers.set("Content-Type", type);
  headers.set("Accept", request.headers.get("Accept") ?? "application/json");
  headers.set("Authorization", `Bearer ${env.SERVER_TOKEN}`);
  return headers;
}

function forwardResponse(res: Response): Response {
  return new Response(res.body, {
    status: res.status,
    headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
  });
}

async function buildInit(
  request: Request,
  env: Env,
  limits: WaitLimits,
  pathname: string,
): Promise<RequestInit> {
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  return {
    method: request.method,
    headers: forwardHeaders(request, env),
    body: hasBody ? await request.arrayBuffer() : undefined,
    signal: AbortSignal.timeout(waitLimitMs(request, pathname, limits)),
  };
}

export async function proxyToMac(
  request: Request,
  env: Env,
  limits: WaitLimits = WAIT_LIMITS,
): Promise<Response> {
  if (!env.SERVER_TOKEN) return offline();
  const { pathname, search } = new URL(request.url);
  if (!env.HOME && !env.MAC_ORIGIN) return offline();
  if (env.HOME) {
    try {
      const url = `http://home${pathname}${search}`;
      const res = await env.HOME.fetch(url, await buildInit(request, env, limits, pathname));
      if (TUNNEL_DOWN.has(res.status)) return offline();
      return forwardResponse(res);
    } catch {
      return offline();
    }
  }
  try {
    const init = await buildInit(request, env, limits, pathname);
    const res = await fetch(`${env.MAC_ORIGIN!.replace(/\/+$/, "")}${pathname}${search}`, init);
    if (TUNNEL_DOWN.has(res.status)) return offline();
    return forwardResponse(res);
  } catch {
    return offline();
  }
}
