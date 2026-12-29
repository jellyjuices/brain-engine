import { jsonError } from "./headers.ts";

export interface Env {
  DB: D1Database;
  PASSWORD: string;
  SESSION_SECRET: string;
  RELAY_TOKEN: string;
  SERVER_TOKEN: string;
  MAC_ORIGIN?: string;
  HOME?: Fetcher;
  NO_PASSWORD?: string;
  CAL_TOKEN?: string;
  PAIRING?: string;
}

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function isPasswordOff(env: Env, request: Request): boolean {
  return env.NO_PASSWORD === "1" && LOOPBACK.has(new URL(request.url).hostname);
}

const SESSION_COOKIE = "brain_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const WINDOW_SECONDS = 15 * 60;

const encoder = new TextEncoder();

function toBase64Url(buffer: ArrayBuffer): string {
  let binary = "";
  for (const byte of new Uint8Array(buffer)) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

export async function sha256(text: string): Promise<string> {
  return toBase64Url(await crypto.subtle.digest("SHA-256", encoder.encode(text)));
}

function isSameString(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let i = 0; i < left.length; i += 1) difference |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return difference === 0;
}

export async function safeEqual(a: string, b: string): Promise<boolean> {
  return isSameString(await sha256(a), await sha256(b));
}

export function isSessionConfigured(env: Env): boolean {
  return Boolean(env.PASSWORD) && Boolean(env.SESSION_SECRET);
}

async function sign(env: Env, stamp: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(env.SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const payload = `${stamp}.${await sha256(env.PASSWORD)}`;
  return toBase64Url(await crypto.subtle.sign("HMAC", key, encoder.encode(payload)));
}

export async function createSessionCookie(
  env: Env,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<string> {
  const expiresAt = nowSeconds + MAX_AGE_SECONDS;
  const token = `${expiresAt}.${await sign(env, String(expiresAt))}`;
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${MAX_AGE_SECONDS}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

export function readCookie(request: Request, name: string): string | undefined {
  for (const part of (request.headers.get("Cookie") ?? "").split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return rest.join("=");
  }
  return undefined;
}

export async function isValidSessionToken(
  env: Env,
  token: string | undefined,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<boolean> {
  if (!isSessionConfigured(env) || !token) return false;
  const separator = token.lastIndexOf(".");
  if (separator <= 0) return false;
  const stamp = token.slice(0, separator);
  const expiresAt = Number(stamp);
  if (!Number.isFinite(expiresAt) || expiresAt <= nowSeconds) return false;
  return isSameString(token.slice(separator + 1), await sign(env, stamp));
}

export async function hasValidSession(env: Env, request: Request): Promise<boolean> {
  return (
    isPasswordOff(env, request) || isValidSessionToken(env, readCookie(request, SESSION_COOKIE))
  );
}

export function brainLocked(): Response {
  return jsonError("This brain is locked", 401);
}

function clientKey(request: Request): string {
  return request.headers.get("CF-Connecting-IP") || "unknown";
}

const IPV6_GROUPS = 8;
const NETWORK_GROUPS = 4;

function homeNetwork(ip: string): string {
  if (!ip.includes(":")) return ip;
  const [head = "", tail = ""] = ip.split("::");
  const before = head.split(":").filter(Boolean);
  const after = tail.split(":").filter(Boolean);
  const zeros = Array<string>(Math.max(0, IPV6_GROUPS - before.length - after.length)).fill("0");
  return [...before, ...zeros, ...after].slice(0, NETWORK_GROUPS).join(":");
}

const MAX_ALL_CLIENTS = 200;
const MAX_PER_CLIENT = { unlock: 5, pair: 20 };

export type TryKind = keyof typeof MAX_PER_CLIENT;

function tryKeys(kind: TryKind, request: Request): { client: string; all: string } {
  const ip = clientKey(request);
  return { client: `${kind}:${kind === "pair" ? homeNetwork(ip) : ip}`, all: `${kind}:*` };
}

export const TAKE_TRY = `INSERT INTO login_attempts (ip, count, first_at) VALUES (?1, 1, ?2)
  ON CONFLICT(ip) DO UPDATE SET
    count = CASE WHEN ?2 - first_at >= ?3 THEN 1 ELSE count + 1 END,
    first_at = CASE WHEN ?2 - first_at >= ?3 THEN ?2 ELSE first_at END
  RETURNING count, first_at`;

async function takeTry(env: Env, key: string, limit: number, nowSeconds: number): Promise<number> {
  const row = await env.DB.prepare(TAKE_TRY)
    .bind(key, nowSeconds, WINDOW_SECONDS)
    .first<{ count: number; first_at: number }>();
  if (!row || row.count <= limit) return 0;
  return Math.max(1, row.first_at + WINDOW_SECONDS - nowSeconds);
}

async function waitBeforeTry(
  env: Env,
  kind: TryKind,
  request: Request,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<number> {
  const keys = tryKeys(kind, request);
  const client = await takeTry(env, keys.client, MAX_PER_CLIENT[kind], nowSeconds);
  return client || takeTry(env, keys.all, MAX_ALL_CLIENTS, nowSeconds);
}

export async function tooManyTries(
  env: Env,
  kind: TryKind,
  request: Request,
): Promise<Response | null> {
  const wait = await waitBeforeTry(env, kind, request);
  return wait > 0
    ? jsonError("Too many attempts. Try again later", 429, { "Retry-After": String(wait) })
    : null;
}

export async function clearTries(env: Env, kind: TryKind, request: Request): Promise<void> {
  const keys = tryKeys(kind, request);
  await env.DB.prepare("DELETE FROM login_attempts WHERE ip = ? OR ip = ?")
    .bind(keys.client, keys.all)
    .run();
}

export async function requireRelayToken(env: Env, request: Request): Promise<Response | null> {
  const given = request.headers.get("X-Relay-Token") ?? "";
  if (!env.RELAY_TOKEN || !given || !(await safeEqual(given, env.RELAY_TOKEN)))
    return jsonError("Relay token required", 401);
  return null;
}
