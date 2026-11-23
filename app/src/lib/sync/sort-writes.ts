import { enqueue } from "./outbox.ts";
import type { SortPayload } from "./write-payloads.ts";

export function queueSortNew(path: string, type: string, name: string, when: string) {
  return enqueue<SortPayload>("sort", { path, new: { type, name }, when });
}
