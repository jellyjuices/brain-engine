import type { KeepRequest } from "@shared/groups/index.ts";
import { api } from "./api.ts";
import { enqueue, list, registerHandler, type OutboxItem } from "./outbox.ts";
import { rememberRefusal } from "./refusal-words.ts";

export interface KeepPayload extends KeepRequest {
  note?: string;
}

const KEEP = "keep-group";

export function registerGroupWrites() {
  registerHandler(
    KEEP,
    async (item) => {
      const { id, run, keep, into, new: fresh } = item.payload as KeepPayload;
      const body: KeepRequest = { id, run, keep, into, ...(fresh && { new: fresh }) };
      const res = await api("/api/groups/keep", { body });
      if (!res.ok && !res.offline && res.status === 409) rememberRefusal(item.id, res.error);
      return res;
    },
    { dropOnConflict: true },
  );
}

export function queueKeep(payload: KeepPayload) {
  return enqueue<KeepPayload>(KEEP, payload);
}

export function keepPayloadOf(item: OutboxItem): KeepPayload | null {
  return item.kind === KEEP && item.refused === undefined ? (item.payload as KeepPayload) : null;
}

export async function pendingKeeps(): Promise<KeepPayload[]> {
  const items = await list().catch(() => []);
  return items.flatMap((item) => keepPayloadOf(item) ?? []);
}
