import {
  clearTries,
  clientKey,
  readCookie,
  sha256,
  toBase64Url,
  waitBeforeTry,
  type Env,
} from "./auth.ts";
import { json, jsonError } from "./headers.ts";

const DEVICE_COOKIE = "brain_device";
const COOKIE_SECONDS = 60 * 60 * 24 * 365;
const SEEN_EVERY_MS = 60 * 60 * 1000;

const CODE_MS = 10 * 60 * 1000;
const CODE_LENGTH = 8;
/** 32 characters, so a random byte maps to each one evenly. No I, O, 0 or 1: they look alike. */
const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const MAX_NAME = 60;
const PAIR_TRIES = "pair:";

export const DEVICES_PATH = "/api/devices/";

interface Device {
  id: string;
  last_seen_at: number;
}

function deviceCookie(key: string): string {
  return `${DEVICE_COOKIE}=${key}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${COOKIE_SECONDS}`;
}

function pairFirst(): Response {
  return jsonError("Pair this device first", 401);
}

function isMissingTable(error: unknown): boolean {
  return error instanceof Error && /no such table: (devices|pair_codes)/.test(error.message);
}

async function needTables(work: () => Promise<Response>): Promise<Response> {
  try {
    return await work();
  } catch (error) {
    if (!isMissingTable(error)) throw error;
    return jsonError("Run setup again on your home server, then pair this device", 503);
  }
}

async function findDevice(env: Env, key: string | undefined): Promise<Device | null> {
  if (!key) return null;
  return env.DB.prepare(
    "SELECT id, last_seen_at FROM devices WHERE key_hash = ?1 AND revoked_at IS NULL",
  )
    .bind(await sha256(key))
    .first<Device>();
}

function currentDevice(env: Env, request: Request): Promise<Device | null> {
  return findDevice(env, readCookie(request, DEVICE_COOKIE));
}

/** Pairing is on from the first paired device. Deleting every device does not turn it off. */
async function isPairingOn(env: Env): Promise<boolean> {
  return (await env.DB.prepare("SELECT id FROM devices LIMIT 1").first()) !== null;
}

async function deviceOrDenied(
  env: Env,
  key: string | undefined,
): Promise<Device | Response | null> {
  try {
    const device = await findDevice(env, key);
    if (device) return device;
    return (await isPairingOn(env)) ? pairFirst() : null;
  } catch (error) {
    // A brain set up before pairing has no tables yet, so it has no paired device.
    if (isMissingTable(error)) return null;
    throw error;
  }
}

export async function withDevice(
  env: Env,
  request: Request,
  next: () => Promise<Response>,
): Promise<Response> {
  const key = readCookie(request, DEVICE_COOKIE);
  const device = await deviceOrDenied(env, key);
  if (device instanceof Response) return device;
  const response = await next();
  const now = Date.now();
  if (!device || !key || now - device.last_seen_at < SEEN_EVERY_MS) return response;
  await env.DB.prepare("UPDATE devices SET last_seen_at = ?1 WHERE id = ?2")
    .bind(now, device.id)
    .run();
  response.headers.append("Set-Cookie", deviceCookie(key));
  return response;
}

function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return Array.from(bytes, (byte) => CODE_LETTERS[byte % CODE_LETTERS.length]).join("");
}

/** The caller must have checked the relay token, or be `mintFromDevice`. */
export function mintCode(env: Env): Promise<Response> {
  return needTables(async () => {
    const now = Date.now();
    const code = newCode();
    const expiresAt = now + CODE_MS;
    await env.DB.prepare("DELETE FROM pair_codes WHERE expires_at <= ?1").bind(now).run();
    await env.DB.prepare("INSERT INTO pair_codes (code_hash, expires_at) VALUES (?1, ?2)")
      .bind(await sha256(code), expiresAt)
      .run();
    return json({ code, expires_at: expiresAt });
  });
}

export function mintFromDevice(env: Env, request: Request): Promise<Response> {
  return needTables(async () =>
    (await currentDevice(env, request)) ? mintCode(env) : pairFirst(),
  );
}

/** One DELETE finds and spends the code, so two calls at once cannot both win. */
async function spendCode(env: Env, typed: string): Promise<boolean> {
  const code = typed.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const spent = await env.DB.prepare(
    "DELETE FROM pair_codes WHERE code_hash = ?1 AND expires_at > ?2 RETURNING code_hash",
  )
    .bind(await sha256(code), Date.now())
    .first();
  return spent !== null;
}

async function addDevice(env: Env, name: string): Promise<Response> {
  const id = crypto.randomUUID();
  const key = toBase64Url(crypto.getRandomValues(new Uint8Array(32)).buffer);
  const now = Date.now();
  await env.DB.prepare(
    "INSERT INTO devices (id, key_hash, name, created_at, last_seen_at) VALUES (?1, ?2, ?3, ?4, ?4)",
  )
    .bind(id, await sha256(key), name, now)
    .run();
  return json({ paired: true, id, name }, 200, { "Set-Cookie": deviceCookie(key) });
}

function textOf(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function pair(env: Env, request: Request): Promise<Response> {
  const body = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const name = textOf(body.name).slice(0, MAX_NAME);
  if (!name) return jsonError("Name this device", 400);
  const client = clientKey(request);
  const wait = await waitBeforeTry(env, client, PAIR_TRIES);
  if (wait > 0)
    return jsonError("Too many attempts. Try again later", 429, { "Retry-After": String(wait) });
  return needTables(async () => {
    if (!(await spendCode(env, textOf(body.code)))) return jsonError("That code is not right", 401);
    await clearTries(env, client, PAIR_TRIES);
    return addDevice(env, name);
  });
}

export function listDevices(env: Env, request: Request): Promise<Response> {
  return needTables(async () => {
    const current = await currentDevice(env, request);
    const { results } = await env.DB.prepare(
      "SELECT id, name, created_at, last_seen_at FROM devices WHERE revoked_at IS NULL ORDER BY created_at",
    ).all<Device & { name: string; created_at: number }>();
    return json({ devices: results.map((d) => ({ ...d, current: d.id === current?.id })) });
  });
}

export function deleteDevice(env: Env, request: Request): Promise<Response> {
  return needTables(async () => {
    const id = new URL(request.url).pathname.slice(DEVICES_PATH.length);
    const gone = await env.DB.prepare(
      "UPDATE devices SET revoked_at = ?1 WHERE id = ?2 AND revoked_at IS NULL RETURNING id",
    )
      .bind(Date.now(), id)
      .first();
    return gone ? json({ ok: true }) : jsonError("That device is not paired", 404);
  });
}
