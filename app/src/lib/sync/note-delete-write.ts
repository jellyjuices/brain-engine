import { api } from "./api.ts";
import { notePath } from "./edit-send.ts";
import { enqueue, registerHandler } from "./outbox.ts";

interface NoteDeletePayload {
  path: string;
}

export function registerNoteDeleteWrite() {
  registerHandler("note-delete", (item) =>
    api(notePath((item.payload as NoteDeletePayload).path), { method: "DELETE" }),
  );
}

export function queueNoteDelete(path: string) {
  return enqueue<NoteDeletePayload>("note-delete", { path });
}
