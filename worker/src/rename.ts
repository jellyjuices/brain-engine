import { brainLocked, hasValidSession, type Env } from "./auth.ts";
import { findDevice, missingDatabase, noSuchDevice } from "./devices.ts";
import { json, jsonError } from "./headers.ts";

const MAX_NAME_LETTERS = 60;

export function badName(): Response {
  return jsonError(`A name needs 1 to ${MAX_NAME_LETTERS} letters`, 400);
}

export function cleanName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const name = [...raw]
    .filter((c) => c.charCodeAt(0) >= 32)
    .join("")
    .trim();
  const letters = [...new Intl.Segmenter().segment(name)].length;
  return letters >= 1 && letters <= MAX_NAME_LETTERS ? name : null;
}

export async function renameDevice(
  env: Env,
  request: Request,
  id: string,
  fromHomeServer = false,
): Promise<Response> {
  const noDb = missingDatabase(env);
  if (noDb) return noDb;
  const unlocked = fromHomeServer || (await hasValidSession(env, request));
  if (!unlocked && (await findDevice(env, request))?.id !== id) return brainLocked();
  const body = (await request.json().catch(() => null)) as { name?: unknown } | null;
  const name = cleanName(body?.name);
  if (!name) return badName();
  const done = await env.DB.prepare(
    "UPDATE devices SET name = ?1 WHERE id = ?2 AND revoked_at IS NULL AND (?3 = 1 OR name = '') RETURNING id",
  )
    .bind(name, id, unlocked ? 1 : 0)
    .first<{ id: string }>();
  if (!done) return unlocked ? noSuchDevice() : brainLocked();
  return json({ renamed: true, id, name });
}
