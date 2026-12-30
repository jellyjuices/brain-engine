import { api } from "./api.ts";
import { enqueue, registerHandler } from "./outbox.ts";

type LinePayload =
  | { path: string; line: string; into: string }
  | { path: string; line: string; new: { type: string; name: string } };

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

interface CloseQuestionPayload {
  path: string;
  line: string;
}

export function registerLineWrites() {
  registerHandler("move-line", (item) =>
    api("/api/move-line", { body: item.payload as LinePayload }),
  );
  registerHandler("delete-line", (item) =>
    api("/api/delete-line", { body: item.payload as DeleteLinePayload }),
  );
  registerHandler("close-question", (item) =>
    api("/api/close-question", { body: item.payload as CloseQuestionPayload }),
  );
  registerHandler("tags", (item) => api("/api/tags", { body: item.payload as TagsPayload }));
}

export function queueDeleteLine(path: string, line: string) {
  return enqueue<DeleteLinePayload>("delete-line", { path, line });
}

export function queueMoveLine(path: string, line: string, into: string) {
  return enqueue<LinePayload>("move-line", { path, line, into });
}

export function queueMoveLineNew(path: string, line: string, type: string, name: string) {
  return enqueue<LinePayload>("move-line", { path, line, new: { type, name } });
}

export function queueTags(path: string, line: string, add: string[], remove: string[]) {
  return enqueue<TagsPayload>("tags", { path, line, add, remove });
}

export function queueNoteTags(path: string, add: string[], remove: string[]) {
  return enqueue<TagsPayload>("tags", { path, add, remove });
}

export function queueCloseQuestion(path: string, line: string) {
  return enqueue<CloseQuestionPayload>("close-question", { path, line });
}
