import type { StoredNote } from "@/lib/notes/model.ts";

export interface NoteRequest {
  about: StoredNote;
  save: (text: string, date: string | null) => Promise<boolean>;
}

export interface AddRequest {
  into?: string;
  text?: string;
  from?: string;
  note?: NoteRequest;
}

const EVENT = "brain:add-request";
let pending: AddRequest | null = null;

export function requestAdd(request: AddRequest = {}) {
  pending = request;
  dispatchEvent(new Event(EVENT));
}

export function takeAddRequest(): AddRequest | null {
  const request = pending;
  pending = null;
  return request;
}

export function onAddRequest(fn: () => void): () => void {
  addEventListener(EVENT, fn);
  return () => removeEventListener(EVENT, fn);
}
