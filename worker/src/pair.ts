import {
  clearTries,
  clientKey,
  hasValidSession,
  requireRelayToken,
  sha256,
  tooManyTries,
  type Env,
} from "./auth.ts";
import {
  clearDeviceCookie,
  deviceCookie,
  findDevice,
  missingDatabase,
  newDeviceKey,
  notPaired,
  nowSeconds,
  type DeviceRow,
} from "./devices.ts";
import { json, jsonError } from "./headers.ts";

const CODE_LIFE_SECONDS = 10 * 60;
const CODE_LENGTH = 8;
const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const MAX_NAME = 60;
const DEFAULT_NAME = "This device";
const BAD_CODE = "That code is wrong or has ended";

function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return [...bytes].map((byte) => CODE_LETTERS[byte % CODE_LETTERS.length]).join("");
}

function normalCode(raw: unknown): string {
  return typeof raw === "string" ? raw.toUpperCase().replace(/[\s-]/g, "") : "";
}

function cleanName(raw: unknown): string {
  if (typeof raw !== "string") return DEFAULT_NAME;
  const name = [...raw]
    .filter((c) => c.charCodeAt(0) >= 32)
    .join("")
    .trim()
    .slice(0, MAX_NAME);
  return name || DEFAULT_NAME;
}

export async function mintCode(env: Env, request: Request): Promise<Response> {
  const noDb = missingDatabase(env);
  if (noDb) return noDb;
  if (request.headers.has("X-Relay-Token")) {
    const denied = await requireRelayToken(env, request);
    if (denied) return denied;
  } else if (!(await findDevice(env, request)) || !(await hasValidSession(env, request))) {
    return notPaired();
  }
  const code = newCode();
  const now = nowSeconds();
  await env.DB.prepare("DELETE FROM pair_codes WHERE expires_at <= ?").bind(now).run();
  await env.DB.prepare(
    "INSERT INTO pair_codes (code_hash, created_at, expires_at) VALUES (?, ?, ?)",
  )
    .bind(await sha256(code), now, now + CODE_LIFE_SECONDS)
    .run();
  return json({ code, expires_at: now + CODE_LIFE_SECONDS, expires_in: CODE_LIFE_SECONDS });
}

export async function pair(env: Env, request: Request): Promise<Response> {
  const noDb = missingDatabase(env);
  if (noDb) return noDb;
  const key = `pair:${clientKey(request)}`;
  const tooMany = await tooManyTries(env, key);
  if (tooMany) return tooMany;
  const body = (await request.json().catch(() => ({}))) as { code?: unknown; name?: unknown };
  const code = normalCode(body.code);
  if (code.length !== CODE_LENGTH) return jsonError(BAD_CODE, 400);
  const now = nowSeconds();
  const used = await env.DB.prepare(
    "DELETE FROM pair_codes WHERE code_hash = ? AND expires_at > ? RETURNING code_hash",
  )
    .bind(await sha256(code), now)
    .first<{ code_hash: string }>();
  if (!used) return jsonError(BAD_CODE, 400);
  await clearTries(env, key);
  const deviceKey = newDeviceKey();
  const id = crypto.randomUUID();
  await env.DB.prepare(
    "INSERT INTO devices (id, key_hash, name, created_at, last_seen) VALUES (?, ?, ?, ?, ?)",
  )
    .bind(id, await sha256(deviceKey), cleanName(body.name), now, now)
    .run();
  return json({ paired: true, id }, 200, { "Set-Cookie": deviceCookie(deviceKey) });
}

export async function listDevices(env: Env, request: Request): Promise<Response> {
  const noDb = missingDatabase(env);
  if (noDb) return noDb;
  const me = await findDevice(env, request);
  const { results } = await env.DB.prepare(
    "SELECT id, name, created_at, last_seen FROM devices WHERE revoked_at IS NULL ORDER BY created_at ASC, id ASC",
  ).all<DeviceRow>();
  return json({ devices: results.map((row) => ({ ...row, current: row.id === me?.id })) });
}

export async function deleteDevice(env: Env, request: Request, id: string): Promise<Response> {
  const noDb = missingDatabase(env);
  if (noDb) return noDb;
  const me = await findDevice(env, request);
  const done = await env.DB.prepare(
    "UPDATE devices SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL RETURNING id",
  )
    .bind(nowSeconds(), id)
    .first<{ id: string }>();
  if (!done) return jsonError("No such device", 404);
  const headers: Record<string, string> =
    me?.id === id ? { "Set-Cookie": clearDeviceCookie() } : {};
  return json({ deleted: true, id, self: me?.id === id }, 200, headers);
}
