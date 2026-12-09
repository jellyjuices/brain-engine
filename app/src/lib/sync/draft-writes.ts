import { api, type ApiResult } from "./api.ts";
import {
  enqueue,
  isPermanent,
  isSending,
  list,
  registerHandler,
  remove,
  type OutboxItem,
} from "./outbox.ts";

const SAVE = "draft-save";
const DROP = "draft-drop";
const KEPT: ApiResult = { ok: true, status: 200, data: {} };

interface DraftPayload {
  id: string;
  data?: Record<string, unknown>;
}

export function isDraftItem(item: Pick<OutboxItem, "kind">): boolean {
  return item.kind === SAVE || item.kind === DROP;
}

async function sendDraft(item: OutboxItem): Promise<ApiResult> {
  const { id, data } = item.payload as DraftPayload;
  const res =
    item.kind === SAVE
      ? await api("/api/drafts", { body: { id, kind: "add", data } })
      : await api(`/api/drafts/${id}`, { method: "DELETE" });
  return res.ok || res.offline || !isPermanent(res.status) ? res : KEPT;
}

export function registerDraftWrites() {
  registerHandler(SAVE, sendDraft);
  registerHandler(DROP, sendDraft);
}

async function replaceWaiting(id: string, next: () => Promise<unknown>) {
  const old = (await list()).filter(
    (i) =>
      isDraftItem(i) &&
      i.refused === undefined &&
      !isSending(i.id) &&
      (i.payload as DraftPayload).id === id,
  );
  for (const i of old) await remove(i.id);
  await next();
}

let turn: Promise<unknown> = Promise.resolve();

export function queueDraft(id: string, data: Record<string, unknown> | null): Promise<void> {
  const job = turn.then(() =>
    replaceWaiting(id, () => (data ? enqueue(SAVE, { id, data }) : enqueue(DROP, { id }))).catch(
      () => {},
    ),
  );
  turn = job;
  return job.then(() => {});
}
