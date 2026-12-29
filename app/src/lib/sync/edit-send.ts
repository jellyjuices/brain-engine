import { copy } from "@/content/index.ts";
import { api, type ApiResult } from "./api.ts";
import { recordConflict } from "./conflict.ts";
import { enqueue, list, remove, type OutboxItem } from "./outbox.ts";
import { rememberRefusal } from "./refusal-words.ts";
import { toStored } from "@/lib/notes/model.ts";
import { putNotes } from "@/lib/storage/store.ts";
import type { EditPayload, NoteFields } from "./write-payloads.ts";

export function notePath(path: string) {
  return `/api/notes/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export async function sendEdit(item: OutboxItem): Promise<ApiResult> {
  const { path, ...body } = item.payload as EditPayload;
  const res = await api<Record<string, unknown>>(notePath(path), { method: "PUT", body });
  if (res.ok) {
    await putNotes([toStored(res.data)]);
  } else if (!res.offline && res.status === 409 && res.data?.current) {
    await recordConflict({
      path,
      mine: body.body,
      current: toStored(res.data.current as Record<string, unknown>),
    });
  } else if (!res.offline && body.related && res.error.startsWith("No note at")) {
    rememberRefusal(item.id, copy.notes.linkGone);
  }
  return res;
}

async function waitingEdits(path: string) {
  return (await list())
    .filter((i) => i.kind === "edit" && i.refused === undefined)
    .map((i) => ({ id: i.id, payload: i.payload as EditPayload }))
    .filter((i) => i.payload.path === path);
}

function lastOf<K extends keyof NoteFields>(key: K, all: NoteFields[]) {
  const known = all.map((fields) => fields[key]).filter((value) => value !== undefined);
  return known.length ? { [key]: known.at(-1) } : {};
}

async function replaceWaiting(path: string, base: string, next: NoteFields): Promise<EditPayload> {
  const waiting = await waitingEdits(path);
  const all = [...waiting.map((w) => w.payload), next];
  for (const w of waiting) await remove(w.id);
  return {
    path,
    body: next.body,
    base: waiting[0]?.payload.base ?? base,
    tags: next.tags,
    ...lastOf("title", all),
    ...lastOf("date", all),
    ...lastOf("related", all),
  };
}

export async function queueEdit(
  path: string,
  body: string,
  base: string,
  tags?: string[],
  title?: string,
) {
  return enqueue<EditPayload>("edit", await replaceWaiting(path, base, { body, tags, title }));
}

export async function queueNoteSave(path: string, base: string, next: NoteFields) {
  const id = crypto.randomUUID();
  const payload = await replaceWaiting(path, base, next);
  return enqueue<EditPayload>("edit", { ...payload, client_id: id }, id);
}

export async function hasPendingEdit(path: string): Promise<boolean> {
  return (await waitingEdits(path)).length > 0;
}
