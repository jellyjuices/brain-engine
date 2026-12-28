import { copy } from "@/content/index.ts";
import { api, type ApiResult } from "./api.ts";
import { enqueue, isPermanent, type OutboxItem } from "./outbox.ts";
import { rememberRefusal } from "./refusal-words.ts";
import type { TodoEdit } from "./todo-edit.ts";
import type { TodoEditPayload } from "./write-payloads.ts";

function refusedWords(error: string, { into, toward }: TodoEditPayload): string | undefined {
  if (error.includes("is no longer in")) return copy.line.noRoom;
  return (into || toward) && error.startsWith("No note at") ? copy.notes.linkGone : undefined;
}

export async function sendTodoEdit(item: OutboxItem): Promise<ApiResult> {
  const payload = item.payload as TodoEditPayload;
  const res = await api("/api/edit-todo", { body: payload });
  if (res.ok || res.offline || !isPermanent(res.status)) return res;
  const words = refusedWords(res.error, payload);
  if (words) rememberRefusal(item.id, words);
  return res;
}

export function queueTodoEdit(ref: string, { toward, into, ...fields }: TodoEdit) {
  const id = crypto.randomUUID();
  return enqueue<TodoEditPayload>(
    "edit-todo",
    {
      ref,
      ...fields,
      ...(toward && { toward: toward.path }),
      ...(into && { into: into.path }),
      client_id: id,
    },
    id,
  );
}
