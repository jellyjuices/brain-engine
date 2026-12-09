import { api } from "./api.ts";
import { enqueue, registerHandler } from "./outbox.ts";

interface LinePayload {
  path: string;
  line: string;
  into: string;
}

interface DeleteLinePayload {
  path: string;
  line: string;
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
  registerHandler("delete-line", (item) =>
    api("/api/delete-line", { body: item.payload as DeleteLinePayload }),
  );
  registerHandler("tags", (item) => api("/api/tags", { body: item.payload as TagsPayload }));
}

export function queueDeleteLine(path: string, line: string) {
  return enqueue<DeleteLinePayload>("delete-line", { path, line });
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
