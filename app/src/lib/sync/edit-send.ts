import { api, type ApiResult } from "./api.ts";
import { recordConflict } from "./conflict.ts";
import { toStored } from "@/lib/notes/model.ts";
import { putNotes } from "@/lib/storage/store.ts";
import type { EditPayload } from "./write-payloads.ts";

export function notePath(path: string) {
  return `/api/notes/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export async function sendEdit(p: EditPayload): Promise<ApiResult> {
  const res = await api<Record<string, unknown>>(notePath(p.path), {
    method: "PUT",
    body: { body: p.body, base: p.base, tags: p.tags },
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
