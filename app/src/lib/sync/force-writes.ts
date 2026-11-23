import { api } from "./api.ts";
import { enqueue, registerHandler, type OutboxItem } from "./outbox.ts";
import { toStored } from "@/lib/notes/model.ts";
import { putNotes } from "@/lib/storage/store.ts";

export interface ForcePayload {
  path: string;
  body: string;
}

type ForcePushResponse = Record<string, unknown> & { replaced: boolean };

export function registerForceWrites() {
  registerHandler("force-push", async (item) => {
    const res = await api<ForcePushResponse>("/api/force-push", {
      body: item.payload as ForcePayload,
    });
    if (res.ok) await putNotes([toStored(res.data)]);
    return res;
  });
}

export function queueForcePush(path: string, body: string) {
  return enqueue<ForcePayload>("force-push", { path, body });
}

export function forcePayload(item: OutboxItem): ForcePayload | null {
  if (item.kind !== "edit" && item.kind !== "force-push") return null;
  const { path, body } = item.payload as ForcePayload;
  return path && typeof body === "string" ? { path, body } : null;
}
