import type { ApiResult } from "./api.ts";
import { hasKey, LockedError, open, seal } from "@/lib/lock/vault.ts";
import { STORE } from "@/lib/storage/keys.ts";
import { startLanding } from "./landing.ts";
import { changed, onOutboxChange, run, type Row } from "./outbox-db.ts";
import { markRefused } from "./outbox-refused.ts";
import { showCareFrom } from "@/lib/platform/care.ts";
import { rememberGoalEdit } from "./goal-edits.ts";
import { rememberLanded } from "./landed-paths.ts";
import { rememberUndoId } from "./undo-ids.ts";

export { onOutboxChange };

export interface OutboxItem<P = unknown> {
  id: string;
  kind: string;
  payload: P;
  created_at: string;
  refused?: number;
}

export type Handler = (item: OutboxItem) => Promise<ApiResult>;

const SYNC_TAG = "outbox";

const handlers = new Map<string, Handler>();
let flushing: Promise<FlushResult> | null = null;

export interface FlushResult {
  sent: string[];
  dropped: string[];
  left: number;
}

const dropOnConflict = new Set(["edit"]);

export function registerHandler(
  kind: string,
  handler: Handler,
  opts: { dropOnConflict?: boolean } = {},
) {
  handlers.set(kind, handler);
  if (opts.dropOnConflict) dropOnConflict.add(kind);
}

let lastStamp = 0;
function stamp() {
  return new Date((lastStamp = Math.max(Date.now(), lastStamp + 1))).toISOString();
}

export async function enqueue<P>(
  kind: string,
  payload: P,
  id: string = crypto.randomUUID(),
): Promise<OutboxItem<P>> {
  const item: OutboxItem<P> = { id, kind, payload, created_at: stamp() };
  const row: Row = {
    id,
    created_at: item.created_at,
    sealed: await seal({ kind, payload }, `${STORE.outbox}/${id}`),
  };
  await run("readwrite", (s) => s.put(row));
  changed();
  void requestBackgroundSync();
  return item;
}

export async function list(): Promise<OutboxItem[]> {
  if (!hasKey()) throw new LockedError();
  const rows = await run("readonly", (s) => s.getAll() as IDBRequest<Row[]>);
  rows.sort((a, b) => a.created_at.localeCompare(b.created_at));
  return Promise.all(
    rows.map(async (r): Promise<OutboxItem> => {
      const { kind, payload } = await open<{ kind: string; payload: unknown }>(
        r.sealed,
        `${STORE.outbox}/${r.id}`,
      );
      return {
        id: r.id,
        kind,
        payload,
        created_at: r.created_at,
        ...(r.refused !== undefined && { refused: r.refused }),
      };
    }),
  );
}

export function count() {
  return run("readonly", (s) => s.count());
}

export async function countWaiting() {
  const rows = await run("readonly", (s) => s.getAll() as IDBRequest<Row[]>);
  return rows.filter((r) => r.refused === undefined).length;
}

export async function has(id: string): Promise<boolean> {
  return (await run("readonly", (s) => s.getKey(id))) !== undefined;
}

export async function isWaiting(id: string): Promise<boolean> {
  const row = await run("readonly", (s) => s.get(id) as IDBRequest<Row | undefined>);
  return row !== undefined && row.refused === undefined;
}

export async function remove(id: string) {
  await run("readwrite", (s) => s.delete(id));
  changed();
}

export function isPermanent(status: number) {
  return status >= 400 && status < 500 && ![401, 408, 429].includes(status);
}

function keepRefused(item: OutboxItem, status: number) {
  if (dropOnConflict.has(item.kind) && status === 409) return remove(item.id);
  return markRefused(item.id, status);
}

let sendingId: string | null = null;

export function isSending(id: string): boolean {
  return sendingId === id;
}

let followUp: Promise<FlushResult> | null = null;

export function flush(): Promise<FlushResult> {
  if (!flushing) {
    flushing = doFlush().finally(() => (flushing = null));
    return flushing;
  }
  followUp ??= flushing
    .catch(() => undefined)
    .then(() => {
      followUp = null;
      return flush();
    });
  return followUp;
}

async function doFlush(): Promise<FlushResult> {
  const result: FlushResult = { sent: [], dropped: [], left: 0 };
  const items = await list();
  for (const item of items) {
    if (item.refused !== undefined) continue;
    const handler = handlers.get(item.kind);
    if (!handler) break;
    sendingId = item.id;
    const res = await handler(item).finally(() => (sendingId = null));
    if (res.ok) {
      rememberUndoId(item.id, res.data);
      rememberLanded(item.id, res.data);
      showCareFrom(res.data);
      startLanding(item, res.data);
      rememberGoalEdit(item);
      await remove(item.id);
      result.sent.push(item.id);
    } else if (!res.offline && isPermanent(res.status)) {
      await keepRefused(item, res.status);
      result.dropped.push(item.id);
    } else break;
  }
  result.left = await count();
  return result;
}

async function requestBackgroundSync() {
  try {
    const reg = await navigator.serviceWorker?.ready;
    await (
      reg as
        | (ServiceWorkerRegistration & { sync?: { register(tag: string): Promise<void> } })
        | undefined
    )?.sync?.register(SYNC_TAG);
  } catch {}
}

export function autoFlush(onResult?: (r: FlushResult) => void): () => void {
  function go() {
    void flush()
      .then((r) => (r.sent.length || r.dropped.length) && onResult?.(r))
      .catch(() => {});
  }
  function onVisible() {
    return document.visibilityState === "visible" && go();
  }
  function onMessage(e: MessageEvent) {
    return (e.data as { type?: string } | null)?.type === "flush-outbox" && go();
  }
  window.addEventListener("online", go);
  document.addEventListener("visibilitychange", onVisible);
  navigator.serviceWorker?.addEventListener("message", onMessage);
  go();
  return () => {
    window.removeEventListener("online", go);
    document.removeEventListener("visibilitychange", onVisible);
    navigator.serviceWorker?.removeEventListener("message", onMessage);
  };
}
