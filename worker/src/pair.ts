import {
  clearTries,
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
  knownType,
  missingDatabase,
  newDeviceKey,
  noSuchDevice,
  notPaired,
  nowSeconds,
  type DeviceRow,
} from "./devices.ts";
import { json } from "./headers.ts";

const CODE_LIFE_SECONDS = 10 * 60;
const CODE_LENGTH = 8;
const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const EXPIRED_CODE_KEPT_SECONDS = 24 * 60 * 60;
const MAX_LIVE_CODES = 5;
const REMOVE_OLDEST_CODES = `DELETE FROM pair_codes WHERE code_hash IN (
  SELECT code_hash FROM pair_codes WHERE expires_at > ?1
  ORDER BY created_at DESC, rowid DESC LIMIT -1 OFFSET ?2)`;
const BAD_CODES = { wrong: "That code is wrong", expired: "That code has expired" };

function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return [...bytes].map((byte) => CODE_LETTERS[byte % CODE_LETTERS.length]).join("");
}

function normalCode(raw: unknown): string {
  return typeof raw === "string" ? raw.toUpperCase().replace(/[\s-]/g, "") : "";
}

function badCode(code: keyof typeof BAD_CODES): Response {
  return json({ error: BAD_CODES[code], code }, 400);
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
  await env.DB.prepare("DELETE FROM pair_codes WHERE expires_at <= ?")
    .bind(now - EXPIRED_CODE_KEPT_SECONDS)
    .run();
  await env.DB.prepare(
    "INSERT INTO pair_codes (code_hash, created_at, expires_at) VALUES (?, ?, ?)",
  )
    .bind(await sha256(code), now, now + CODE_LIFE_SECONDS)
    .run();
  await env.DB.prepare(REMOVE_OLDEST_CODES).bind(now, MAX_LIVE_CODES).run();
  return json({ code, expires_at: now + CODE_LIFE_SECONDS, expires_in: CODE_LIFE_SECONDS });
}

async function isKeptCode(env: Env, codeHash: string): Promise<boolean> {
  const row = await env.DB.prepare("SELECT code_hash FROM pair_codes WHERE code_hash = ?")
    .bind(codeHash)
    .first<{ code_hash: string }>();
  return row !== null;
}

export async function pair(env: Env, request: Request): Promise<Response> {
  const noDb = missingDatabase(env);
  if (noDb) return noDb;
  const tooMany = await tooManyTries(env, "pair", request);
  if (tooMany) return tooMany;
  const body = (await request.json().catch(() => null)) as {
    code?: unknown;
    type?: unknown;
  } | null;
  const code = normalCode(body?.code);
  if (code.length !== CODE_LENGTH) return badCode("wrong");
  const now = nowSeconds();
  const codeHash = await sha256(code);
  const used = await env.DB.prepare(
    "DELETE FROM pair_codes WHERE code_hash = ? AND expires_at > ? RETURNING code_hash",
  )
    .bind(codeHash, now)
    .first<{ code_hash: string }>();
  if (!used) return badCode((await isKeptCode(env, codeHash)) ? "expired" : "wrong");
  await clearTries(env, "pair", request);
  const deviceKey = newDeviceKey();
  const id = crypto.randomUUID();
  await env.DB.prepare(
    "INSERT INTO devices (id, key_hash, name, created_at, last_seen, type) VALUES (?, ?, '', ?, ?, ?)",
  )
    .bind(id, await sha256(deviceKey), now, now, knownType(body?.type))
    .run();
  return json({ paired: true, id }, 200, { "Set-Cookie": deviceCookie(deviceKey) });
}

export async function listDevices(env: Env, request: Request): Promise<Response> {
  const noDb = missingDatabase(env);
  if (noDb) return noDb;
  const me = await findDevice(env, request);
  const { results } = await env.DB.prepare(
    "SELECT id, name, type, created_at, last_seen FROM devices WHERE revoked_at IS NULL ORDER BY created_at ASC, id ASC",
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
  if (!done) return noSuchDevice();
  const headers: Record<string, string> =
    me?.id === id ? { "Set-Cookie": clearDeviceCookie() } : {};
  return json({ deleted: true, id, self: me?.id === id }, 200, headers);
}
