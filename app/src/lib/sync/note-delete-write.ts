import { api } from "./api.ts";
import { notePath } from "./edit-send.ts";
import { enqueue, registerHandler } from "./outbox.ts";

interface NoteDeletePayload {
  path: string;
  links?: boolean;
}

export function registerNoteDeleteWrite() {
  registerHandler("note-delete", (item) =>
    api(notePath((item.payload as NoteDeletePayload).path), { method: "DELETE", body: (item.payload as NoteDeletePayload).links ? JSON.stringify({ links: true }) : undefined }),
  );
}

export function queueNoteDelete(path: string, links = false) {
  return enqueue<NoteDeletePayload>("note-delete", { path, links });
}
