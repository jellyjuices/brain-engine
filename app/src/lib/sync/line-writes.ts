import { api } from "./api.ts";
import { enqueue, registerHandler } from "./outbox.ts";

interface LinePayload {
  path: string;
  line: string;
  into: string;
}

export function registerLineWrites() {
  registerHandler("move-line", (item) =>
    api("/api/move-line", { body: item.payload as LinePayload }),
  );
}

export function queueMoveLine(path: string, line: string, into: string) {
  return enqueue<LinePayload>("move-line", { path, line, into });
}
