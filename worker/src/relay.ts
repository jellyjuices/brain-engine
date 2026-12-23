import type { Env } from "./auth.ts";
import { json, jsonError } from "./headers.ts";

const MAX_BODY_BYTES = 64 * 1024;
const MAX_ACK_IDS = 500;

interface Row {
  client_id: string;
  created_at: string;
  text: string;
  tags: string;
  received_at: number;
  into_path: string | null;
  from_path: string | null;
  toward_path: string | null;
}

const NEW_COLUMNS = ["from_path", "toward_path"];

async function addMissingColumn(env: Env, error: unknown): Promise<boolean> {
  const message = error instanceof Error ? error.message : "";
  const column = NEW_COLUMNS.find((name) =>
    [`no such column: ${name}`, `no column named ${name}`].some((said) => message.includes(said)),
  );
  if (!column) return false;
  try {
    await env.DB.prepare(`ALTER TABLE inbox ADD COLUMN ${column} TEXT`).run();
  } catch (alter) {
    if (!(alter instanceof Error && alter.message.includes("duplicate column"))) throw alter;
  }
  return true;
}

async function withNewColumns<T>(env: Env, query: () => Promise<T>): Promise<T> {
  try {
    return await query();
  } catch (error) {
    if (!(await addMissingColumn(env, error))) throw error;
    return withNewColumns(env, query);
  }
}

function byteLength(s: string) {
  return new TextEncoder().encode(s).length;
}

function result(row: Pick<Row, "client_id" | "received_at">, duplicate: boolean): Response {
  return json({ ok: true, client_id: row.client_id, received_at: row.received_at, duplicate });
}

const MAX_INTO = 200;

function validInto(into: unknown): into is string {
  if (typeof into !== "string" || !into || into.length > MAX_INTO) return false;
  if (
    !into.endsWith(".md") ||
    into.startsWith("/") ||
    into.includes("\\") ||
    [...into].some((c) => c.charCodeAt(0) < 32)
  )
    return false;
  return !into.split("/").some((part) => part === ".." || part === "." || part === "");
}

function cleanTags(tags: unknown): string[] {
  return Array.isArray(tags)
    ? tags.filter((t): t is string => typeof t === "string").slice(0, 20)
    : [];
}

type Capture = {
  client_id: string;
  text: string;
  created_at: unknown;
  tags: unknown;
  into: string | null;
  from: string | null;
  toward: string | null;
};

const TOO_BIG = "That capture is too big (64 KB at most)";

function badPath(value: unknown) {
  return value !== undefined && value !== null && !validInto(value);
}

function pathOrNull(value: unknown) {
  return typeof value === "string" ? value : null;
}

function readCapture(raw: string): Capture | Response {
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return jsonError("Send JSON", 400);
  }
  const { client_id, text } = body;
  if (typeof client_id !== "string" || !client_id) return jsonError("client_id is required", 400);
  if (typeof text !== "string" || !text.trim()) return jsonError("text is required", 400);
  if (badPath(body.into)) return jsonError("into must be a note path like areas/fitness.md", 400);
  if (badPath(body.from))
    return jsonError("from must be a note path like resources/roof-quote.md", 400);
  if (badPath(body.toward)) return jsonError("toward must be a note path like goals/run.md", 400);
  return {
    client_id,
    text,
    created_at: body.created_at,
    tags: body.tags,
    into: pathOrNull(body.into),
    from: pathOrNull(body.from),
    toward: pathOrNull(body.toward),
  };
}

function rowOf(env: Env, clientId: string) {
  return env.DB.prepare("SELECT client_id, received_at FROM inbox WHERE client_id = ?")
    .bind(clientId)
    .first<Row>();
}

export async function addToInbox(env: Env, request: Request): Promise<Response> {
  const declared = Number(request.headers.get("Content-Length") ?? 0);
  if (declared > MAX_BODY_BYTES) return jsonError(TOO_BIG, 413);
  const raw = await request.text();
  if (byteLength(raw) > MAX_BODY_BYTES) return jsonError(TOO_BIG, 413);
  const body = readCapture(raw);
  if (body instanceof Response) return body;

  const existing = await rowOf(env, body.client_id);
  if (existing) return result(existing, true);

  const receivedAt = Date.now();
  const createdAt =
    typeof body.created_at === "string" ? body.created_at : new Date(receivedAt).toISOString();
  const tags = JSON.stringify(cleanTags(body.tags));
  await withNewColumns(env, () =>
    env.DB.prepare(
      "INSERT OR IGNORE INTO inbox (client_id, created_at, text, tags, received_at, into_path, from_path, toward_path) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    )
      .bind(
        body.client_id,
        createdAt,
        body.text,
        tags,
        receivedAt,
        body.into,
        body.from,
        body.toward,
      )
      .run(),
  );
  const stored = await rowOf(env, body.client_id);
  return result(
    stored ?? { client_id: body.client_id, received_at: receivedAt },
    stored?.received_at !== receivedAt,
  );
}

export async function pending(env: Env): Promise<Response> {
  const { results } = await withNewColumns(env, () =>
    env.DB.prepare(
      "SELECT client_id, created_at, text, tags, received_at, into_path, from_path, toward_path FROM inbox ORDER BY received_at ASC",
    ).all<Row>(),
  );
  const items = results.map((r) => ({
    client_id: r.client_id,
    created_at: r.created_at,
    text: r.text,
    tags: JSON.parse(r.tags) as string[],
    ...(r.into_path ? { into: r.into_path } : {}),
    ...(r.from_path ? { from: r.from_path } : {}),
    ...(r.toward_path ? { toward: r.toward_path } : {}),
  }));
  return json({ items });
}

export async function ack(env: Env, request: Request): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as { client_ids?: unknown };
  if (!Array.isArray(body.client_ids)) return jsonError("client_ids must be a list", 400);
  const ids = body.client_ids
    .filter((i): i is string => typeof i === "string")
    .slice(0, MAX_ACK_IDS);
  await Promise.all(
    ids.map((id) => env.DB.prepare("DELETE FROM inbox WHERE client_id = ?").bind(id).run()),
  );
  return json({ ok: true, acked: ids.length });
}
