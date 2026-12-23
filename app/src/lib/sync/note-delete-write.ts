import { api } from "./api.ts";
import { notePath } from "./edit-send.ts";
import { enqueue, registerHandler } from "./outbox.ts";

export interface NoteDeletePayload {
  path: string;
  links?: boolean;
}

export function registerNoteDeleteWrite() {
  registerHandler("note-delete", (item) => {
    const { path, links } = item.payload as NoteDeletePayload;
    return api(notePath(path), { method: "DELETE", body: links ? { links: true } : undefined });
  });
}

export function queueNoteDelete(path: string, links = false) {
  return enqueue<NoteDeletePayload>("note-delete", { path, links });
}
