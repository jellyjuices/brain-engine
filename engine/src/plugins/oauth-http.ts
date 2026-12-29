const OAUTH_MS = 15_000;

export class SignInError extends Error {}

export type Json = Record<string, unknown>;

const isJson = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

async function jsonOf(res: Response): Promise<Json | undefined> {
  try {
    const body: unknown = await res.json();
    return isJson(body) ? body : undefined;
  } catch {
    return undefined;
  }
}

async function call(url: string, init: RequestInit): Promise<Response | undefined> {
  try {
    return await fetch(url, { redirect: "error", signal: AbortSignal.timeout(OAUTH_MS), ...init });
  } catch {
    return undefined;
  }
}

export async function getJson(url: string): Promise<Json | undefined> {
  const res = await call(url, { headers: { Accept: "application/json" } });
  return res?.ok ? jsonOf(res) : undefined;
}

export async function postJson(url: string, body: Json): Promise<Json | undefined> {
  const res = await call(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  return res?.ok ? jsonOf(res) : undefined;
}

export async function postForm(url: string, fields: Record<string, string | undefined>) {
  const form = new URLSearchParams();
  for (const [key, value] of Object.entries(fields)) if (value) form.set(key, value);
  const res = await call(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: form,
  });
  return res?.ok ? jsonOf(res) : undefined;
}

export async function challengeOf(server: string): Promise<string | undefined> {
  const res = await call(server, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }),
  });
  const header = res?.headers.get("www-authenticate") ?? "";
  return /resource_metadata="([^"]+)"/.exec(header)?.[1];
}

export const textOf = (value: unknown): string | undefined =>
  typeof value === "string" && value ? value : undefined;
