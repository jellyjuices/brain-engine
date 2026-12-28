import { api, type ApiResult } from "./api.ts";
import { recordConflict } from "./conflict.ts";
import { enqueue, list, remove } from "./outbox.ts";
import { toStored, type StoredNote } from "@/lib/notes/model.ts";
import { getNote, putNotes } from "@/lib/storage/store.ts";
import type { EditPayload } from "./write-payloads.ts";

export function notePath(path: string) {
  return `/api/notes/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export async function sendEdit(p: EditPayload): Promise<ApiResult> {
  const res = await api<Record<string, unknown>>(notePath(p.path), {
    method: "PUT",
    body: { body: p.body, base: p.base, tags: p.tags, title: p.title },
  });
  if (res.ok) {
    await putNotes([toStored(res.data)]);
  } else if (!res.offline && res.status === 409 && res.data?.current) {
    await recordConflict({
      path: p.path,
      mine: p.body,
      current: toStored(res.data.current as Record<string, unknown>),
    });
  }
  return res;
}

async function waitingEdits(path: string) {
  return (await list())
    .filter((i) => i.kind === "edit" && i.refused === undefined)
    .map((i) => ({ id: i.id, payload: i.payload as EditPayload }))
    .filter((i) => i.payload.path === path);
}

export async function queueEdit(
  path: string,
  body: string,
  base: string,
  tags?: string[],
  title?: string,
) {
  const waiting = await waitingEdits(path);
  const oldest = waiting[0]?.payload.base ?? base;
  const named =
    title ??
    waiting
      .map((w) => w.payload.title)
      .filter(Boolean)
      .pop();
  for (const w of waiting) await remove(w.id);
  return enqueue<EditPayload>("edit", {
    path,
    body,
    base: oldest,
    tags,
    ...(named && { title: named }),
  });
}

export async function hasPendingEdit(path: string): Promise<boolean> {
  return (await waitingEdits(path)).length > 0;
}

export async function noteToEdit(path: string): Promise<StoredNote | undefined> {
  if (await hasPendingEdit(path)) return getNote(path);
  const res = await api<Record<string, unknown>>(notePath(path));
  return res.ok ? toStored(res.data) : getNote(path);
}
