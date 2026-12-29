import { PAIR_SYMBOLS, type PairSymbol } from "../../engine/shared/pairing/symbols.ts";
import { brainLocked, hasValidSession, sha256, type Env } from "./auth.ts";
import {
  deviceCookie,
  deviceKeyIn,
  findDevice,
  missingDatabase,
  newDeviceKey,
  notPaired,
  nowSeconds,
  type DeviceRow,
} from "./devices.ts";
import { json, jsonError } from "./headers.ts";

const CLAIM_LIFE_SECONDS = 2 * 60;
const SYMBOL_COUNT = 4;

interface ClaimRow extends Pick<DeviceRow, "id" | "name" | "type" | "created_at"> {
  symbols: string;
  expires_at: number;
}

function drawSymbols(): PairSymbol[] {
  const bytes = crypto.getRandomValues(new Uint8Array(SYMBOL_COUNT));
  return [...bytes].map((byte) => PAIR_SYMBOLS[byte % PAIR_SYMBOLS.length]);
}

function noSuchClaim(): Response {
  return jsonError("No such request", 404);
}

async function forgetOldClaims(env: Env, now: number): Promise<void> {
  await env.DB.prepare("DELETE FROM pair_claims WHERE expires_at <= ?").bind(now).run();
}

export async function requireTrustedDevice(env: Env, request: Request): Promise<Response | null> {
  if (!(await findDevice(env, request))) return notPaired();
  return (await hasValidSession(env, request)) ? null : brainLocked();
}

export async function makeClaim(env: Env, device: Pick<DeviceRow, "name" | "type">) {
  const key = newDeviceKey();
  const id = crypto.randomUUID();
  const symbols = drawSymbols();
  const now = nowSeconds();
  await forgetOldClaims(env, now);
  await env.DB.prepare(
    "INSERT INTO pair_claims (id, key_hash, name, type, symbols, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
  )
    .bind(
      id,
      await sha256(key),
      device.name,
      device.type,
      symbols.join(" "),
      now,
      now + CLAIM_LIFE_SECONDS,
    )
    .run();
  return json({ id, symbols, expires_in: CLAIM_LIFE_SECONDS }, 200, {
    "Set-Cookie": deviceCookie(key),
  });
}

export async function claimStatus(env: Env, request: Request): Promise<Response> {
  const noDb = missingDatabase(env);
  if (noDb) return noDb;
  const now = nowSeconds();
  await forgetOldClaims(env, now);
  const claim = await env.DB.prepare(
    "SELECT id, symbols, expires_at FROM pair_claims WHERE key_hash = ?",
  )
    .bind(await sha256(deviceKeyIn(request)))
    .first<ClaimRow>();
  if (claim)
    return json({
      state: "waiting",
      id: claim.id,
      symbols: claim.symbols.split(" "),
      expires_in: claim.expires_at - now,
    });
  const device = await findDevice(env, request);
  return json(device ? { state: "approved", id: device.id } : { state: "gone" });
}

export async function listClaims(env: Env): Promise<Response> {
  const now = nowSeconds();
  await forgetOldClaims(env, now);
  const { results } = await env.DB.prepare(
    "SELECT id, name, type, symbols, created_at, expires_at FROM pair_claims ORDER BY created_at ASC, rowid ASC",
  ).all<ClaimRow>();
  return json({
    claims: results.map(({ id, name, type, symbols, created_at, expires_at }) => ({
      id,
      name,
      type,
      symbols: symbols.split(" "),
      age: now - created_at,
      expires_in: expires_at - now,
    })),
  });
}

export async function approveClaim(env: Env, id: string): Promise<Response> {
  const now = nowSeconds();
  const [, approved] = await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO devices (id, key_hash, name, created_at, last_seen, type) SELECT id, key_hash, name, ?1, ?1, type FROM pair_claims WHERE id = ?2 AND expires_at > ?1",
    ).bind(now, id),
    env.DB.prepare("DELETE FROM pair_claims WHERE id = ? AND expires_at > ? RETURNING id").bind(
      id,
      now,
    ),
  ]);
  return approved?.results.length ? json({ approved: true, id }) : noSuchClaim();
}

export async function refuseClaim(env: Env, id: string): Promise<Response> {
  const refused = await env.DB.prepare(
    "DELETE FROM pair_claims WHERE id = ? AND expires_at > ? RETURNING id",
  )
    .bind(id, nowSeconds())
    .first<{ id: string }>();
  return refused ? json({ refused: true, id }) : noSuchClaim();
}
