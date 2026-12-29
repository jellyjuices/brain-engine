import { isPasswordOff, readCookie, sha256, type Env } from "./auth.ts";
import { jsonError } from "./headers.ts";

const DEVICE_COOKIE = "brain_device";
const YEAR_SECONDS = 60 * 60 * 24 * 365;
const RENEW_AFTER_SECONDS = 60 * 60 * 24;

const NOT_PAIRED = "Pair this device first";

const DEVICE_TYPES = ["phone", "tablet", "laptop", "desktop"] as const;

type DeviceType = (typeof DEVICE_TYPES)[number];

export interface DeviceRow {
  id: string;
  name: string;
  type: DeviceType | null;
  created_at: number;
  last_seen: number;
}

export function knownType(raw: unknown): DeviceType | null {
  return DEVICE_TYPES.find((type) => type === raw) ?? null;
}

export function noSuchDevice(): Response {
  return jsonError("No such device", 404);
}

export function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

export function missingDatabase(env: Env): Response | null {
  return env.DB ? null : jsonError("The Worker has no database. Run the setup again", 500);
}

export function deviceCookie(key: string): string {
  return `${DEVICE_COOKIE}=${key}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${YEAR_SECONDS}`;
}

export function clearDeviceCookie(): string {
  return `${DEVICE_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

export function newDeviceKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export interface PairedDevice {
  id: string;
  renewCookie?: string;
}

export function deviceKeyIn(request: Request): string {
  return readCookie(request, DEVICE_COOKIE) ?? "";
}

export async function findDevice(env: Env, request: Request): Promise<PairedDevice | null> {
  const key = deviceKeyIn(request);
  if (!key || !env.DB) return null;
  const row = await env.DB.prepare(
    "SELECT id, last_seen FROM devices WHERE key_hash = ? AND revoked_at IS NULL",
  )
    .bind(await sha256(key))
    .first<{ id: string; last_seen: number }>();
  if (!row) return null;
  const now = nowSeconds();
  if (now - row.last_seen < RENEW_AFTER_SECONDS) return { id: row.id };
  await env.DB.prepare("UPDATE devices SET last_seen = ? WHERE id = ?").bind(now, row.id).run();
  return { id: row.id, renewCookie: deviceCookie(key) };
}

export function pairingRequired(env: Env, request: Request): boolean {
  return env.PAIRING === "1" && !isPasswordOff(env, request);
}

export function withRenewedKey(response: Response, device: PairedDevice | null): Response {
  if (!device?.renewCookie) return response;
  if (response.headers.getSetCookie().some((c) => c.startsWith(`${DEVICE_COOKIE}=`)))
    return response;
  const out = new Response(response.body, response);
  out.headers.append("Set-Cookie", device.renewCookie);
  return out;
}

export function notPaired(): Response {
  return jsonError(NOT_PAIRED, 401);
}
