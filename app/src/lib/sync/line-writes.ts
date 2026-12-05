import { api } from "./api.ts";
import { enqueue, registerHandler } from "./outbox.ts";

interface LinePayload {
  path: string;
  line: string;
  into: string;
}

interface TagsPayload {
  path: string;
  line?: string;
  add: string[];
  remove: string[];
}

export function registerLineWrites() {
  registerHandler("move-line", (item) =>
    api("/api/move-line", { body: item.payload as LinePayload }),
  );
  registerHandler("tags", (item) => api("/api/tags", { body: item.payload as TagsPayload }));
}

export function queueMoveLine(path: string, line: string, into: string) {
  return enqueue<LinePayload>("move-line", { path, line, into });
}

export function queueTags(path: string, line: string, add: string[], remove: string[]) {
  return enqueue<TagsPayload>("tags", { path, line, add, remove });
}

export function queueNoteTags(path: string, add: string[], remove: string[]) {
  return enqueue<TagsPayload>("tags", { path, add, remove });
}
