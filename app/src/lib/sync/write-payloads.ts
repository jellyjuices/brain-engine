import type { Priority } from "@shared/line/index.ts";
import type { PriorityPick } from "@/lib/notes/priority.ts";

export interface InboxPayload {
  text: string;
  into?: string;
  tags?: string[];
  priority?: Priority;
  from?: string;
  toward?: string;
}
export interface DonePayload {
  ref: string;
  happened?: string;
  follow_up?: string;
}
export interface MovePayload {
  ref: string;
  when: string;
  who?: string;
  what?: string;
}
export interface DropPayload {
  ref: string;
  why?: string;
}
export interface RefPayload {
  ref: string;
}
export interface TodoEditPayload {
  ref: string;
  text?: string;
  priority?: PriorityPick;
  when?: string;
  toward?: string;
  into?: string;
  client_id?: string;
}
export interface NoteFields {
  body: string;
  tags?: string[];
  title?: string;
  date?: string;
  related?: string;
}
export interface EditPayload extends NoteFields {
  path: string;
  base: string;
  client_id?: string;
}

export interface PersonPayload {
  name: string;
  birthday?: string;
}
export interface JournalPayload {
  title: string;
  text: string;
  date: string;
  about?: string;
}
export interface NoteEntryPayload {
  path: string;
  text: string;
  date: string;
  closes?: string;
}
export interface SubjectPayload {
  type: "Place" | "Thing";
  name: string;
}
export interface SortPayload {
  path: string;
  when: string;
  into?: string;
  new?: { type: string; name: string };
  done?: boolean;
  happened?: string;
}
export interface InboxDropPayload {
  path: string;
}
export interface FilePayload {
  title: string;
  text: string;
  asks?: string[];
}
export interface BirthdayPayload {
  path: string;
  birthday: string;
}

export interface IntakeSavePayload {
  lens?: string;
  stage?: string;
  question: string;
  line: string;
  raw: string;
  by: "owner" | "gemini-nano";
}
export interface IntakeSkipPayload {
  question: string;
  stage?: string;
}
export interface IntakeTrackPayload {
  track: "self" | "work";
}
export interface UndoPayload {
  id: string;
}
