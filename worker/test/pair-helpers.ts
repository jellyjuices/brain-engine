import assert from "node:assert/strict";
import type { DatabaseSync } from "node:sqlite";
import type { Env } from "../src/auth.ts";
import { PASSWORD, call, makeEnv, post } from "./helpers.ts";
import { sqliteD1 } from "./sqlite-d1.ts";

export const RELAY = { "X-Relay-Token": "relay-tok" };

export function pairedEnv(overrides: Partial<Env> = {}) {
  const { db, binding } = sqliteD1();
  return { ...makeEnv({ PAIRING: "1", DB: binding, ...overrides }), db };
}

export function rowsOf(db: DatabaseSync, table: "devices" | "pair_codes") {
  return db
    .prepare(`SELECT * FROM ${table} ORDER BY rowid`)
    .all()
    .map((row) => ({ ...row }));
}

export function withCookies(...cookies: string[]) {
  return { headers: { Cookie: cookies.join("; ") } };
}

export async function mint(env: Env, headers: Record<string, string> = RELAY): Promise<string> {
  const res = await call(env, "/api/pair/code", post({}, headers));
  assert.equal(res.status, 200);
  return ((await res.json()) as { code: string }).code;
}

export async function pairWithNoName(env: Env, type?: string) {
  const res = await call(env, "/api/pair", post({ code: await mint(env), type }));
  assert.equal(res.status, 200);
  const { id } = (await res.json()) as { id: string };
  return { id, cookie: (res.headers.get("Set-Cookie") ?? "").split(";")[0] };
}

export function rename(env: Env, id: string, name: unknown, ...cookies: string[]) {
  return call(env, `/api/devices/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ name }),
    ...withCookies(...cookies),
  });
}

export async function pairDevice(env: Env, name = "Test device"): Promise<string> {
  const { id, cookie } = await pairWithNoName(env);
  assert.equal((await rename(env, id, name, cookie)).status, 200);
  return cookie;
}

export async function unlockWith(env: Env, device: string): Promise<string> {
  const res = await call(env, "/api/unlock", {
    ...post({ password: PASSWORD }),
    headers: { Cookie: device },
  });
  assert.equal(res.status, 200);
  return (res.headers.get("Set-Cookie") ?? "").split(";")[0];
}
