import { withPriorityToken, type Priority } from "@shared/line/index.ts";
import { api } from "./api.ts";
import { sendEdit } from "./edit-send.ts";
import type { Decision } from "./local-edit.ts";
import { enqueue, registerHandler } from "./outbox.ts";
import { registerLineWrites } from "./line-writes.ts";
import { registerRelationWrites } from "./relation-writes.ts";
import { registerGoalWrites } from "./goal-writes.ts";
import { registerForceWrites } from "./force-writes.ts";
import { registerGroupWrites } from "./group-writes.ts";
import { registerNoteDeleteWrite } from "./note-delete-write.ts";
import { registerVoiceWrite } from "./voice.ts";
import { registerDraftWrites } from "./draft-writes.ts";
import { registerWinWrites } from "./win-writes.ts";
import type {
  InboxPayload,
  DonePayload,
  MovePayload,
  DropPayload,
  RefPayload,
  TodoTextPayload,
  TodoPriorityPayload,
  EditPayload,
  PersonPayload,
  JournalPayload,
  NoteEntryPayload,
  SubjectPayload,
  SortPayload,
  InboxDropPayload,
  FilePayload,
  BirthdayPayload,
  IntakeSavePayload,
  IntakeSkipPayload,
  IntakeTrackPayload,
  UndoPayload,
} from "./write-payloads.ts";

export function registerWrites() {
  registerLineWrites();
  registerRelationWrites();
  registerGoalWrites();
  registerForceWrites();
  registerGroupWrites();
  registerNoteDeleteWrite();
  registerVoiceWrite();
  registerDraftWrites();
  registerWinWrites();
  registerHandler("inbox", (item) => {
    const { text, into, tags, priority, from, toward } = item.payload as InboxPayload;
    return api("/api/inbox", {
      body: {
        client_id: item.id,
        text: withPriorityToken(text, priority),
        created_at: item.created_at,
        ...(into && { into }),
        ...(tags?.length && { tags }),
        ...(priority && { priority }),
        ...(from && { from }),
        ...(toward && { toward }),
      },
    });
  });
  registerHandler("done", (item) => api("/api/done", { body: item.payload as DonePayload }));
  registerHandler("move", (item) => api("/api/move", { body: item.payload as MovePayload }));
  registerHandler("drop", (item) => api("/api/drop", { body: item.payload as DropPayload }));
  registerHandler("reopen", (item) => api("/api/reopen", { body: item.payload as RefPayload }));
  registerHandler("skip", (item) => api("/api/skip", { body: item.payload as RefPayload }));
  registerHandler("stop-repeat", (item) =>
    api("/api/stop-repeat", { body: item.payload as RefPayload }),
  );
  registerHandler("edit-todo", (item) =>
    api("/api/edit-todo", { body: item.payload as TodoTextPayload | TodoPriorityPayload }),
  );
  registerHandler("person", (item) => api("/api/people", { body: item.payload as PersonPayload }));
  registerHandler("journal", (item) =>
    api("/api/journal", {
      body: { ...(item.payload as JournalPayload), client_id: item.id },
    }),
  );
  registerHandler("note-entry", (item) =>
    api("/api/note-entry", { body: { ...(item.payload as NoteEntryPayload), client_id: item.id } }),
  );
  registerHandler("subject", (item) =>
    api("/api/subjects", { body: item.payload as SubjectPayload }),
  );
  registerHandler("sort", (item) => api("/api/sort", { body: item.payload as SortPayload }));
  registerHandler("inbox-drop", (item) =>
    api("/api/inbox-drop", { body: item.payload as InboxDropPayload }),
  );
  registerHandler("file", (item) => api("/api/files", { body: item.payload as FilePayload }));
  registerHandler("birthday", (item) =>
    api("/api/birthday", { body: item.payload as BirthdayPayload }),
  );
  registerHandler("intake-save", (item) =>
    api("/api/intake/save", {
      body: { ...(item.payload as IntakeSavePayload), client_id: item.id },
    }),
  );
  registerHandler("intake-skip", (item) =>
    api("/api/intake/skip", { body: item.payload as IntakeSkipPayload }),
  );
  registerHandler("intake-track", (item) =>
    api("/api/intake/track", { body: item.payload as IntakeTrackPayload }),
  );
  registerHandler("undo", (item) => api("/api/undo", { body: item.payload as UndoPayload }));
  registerHandler("edit", (item) => sendEdit(item.payload as EditPayload));
}

export function queueInbox(
  text: string,
  into?: string,
  tags: string[] = [],
  priority?: Priority,
  from?: string,
  toward?: string,
) {
  return enqueue<InboxPayload>("inbox", {
    text,
    ...(into && { into }),
    ...(tags.length && { tags }),
    ...(priority && { priority }),
    ...(from && { from }),
    ...(toward && { toward }),
  });
}

export async function queueDecision(ref: string, d: Decision): Promise<string> {
  function clean<T extends object>(o: T) {
    return Object.fromEntries(
      Object.entries(o).filter(([, v]) => v !== undefined && v !== ""),
    ) as T;
  }
  if (d.kind === "done")
    return (
      await enqueue<DonePayload>(
        "done",
        clean({ ref, happened: d.happened?.trim(), follow_up: d.follow_up?.trim() }),
      )
    ).id;
  if (d.kind === "move")
    return (
      await enqueue<MovePayload>(
        "move",
        clean({ ref, when: d.when, who: d.who?.trim(), what: d.what?.trim() }),
      )
    ).id;
  if (d.kind === "reopen" || d.kind === "skip")
    return (await enqueue<RefPayload>(d.kind, { ref })).id;
  if (d.kind === "stopRepeat") return (await enqueue<RefPayload>("stop-repeat", { ref })).id;
  if (d.kind === "edit")
    return (await enqueue<TodoTextPayload>("edit-todo", { ref, text: d.text.trim() })).id;
  if (d.kind === "priority")
    return (await enqueue<TodoPriorityPayload>("edit-todo", { ref, priority: d.level })).id;
  return (await enqueue<DropPayload>("drop", clean({ ref, why: d.why?.trim() }))).id;
}

export function queuePerson(name: string, birthday?: string) {
  return enqueue<PersonPayload>("person", { name, ...(birthday && { birthday }) });
}

export function queueJournal(p: JournalPayload) {
  return enqueue<JournalPayload>("journal", p);
}

export function queueNoteEntry(p: NoteEntryPayload) {
  return enqueue<NoteEntryPayload>("note-entry", p);
}

export function queueSubject(type: SubjectPayload["type"], name: string) {
  return enqueue<SubjectPayload>("subject", { type, name });
}

export function queueSort(path: string, into: string, when: string, happened?: string) {
  const done = happened === undefined ? {} : { done: true, happened: happened.trim() || undefined };
  return enqueue<SortPayload>("sort", { path, into, when, ...done });
}

export function queueInboxDrop(path: string) {
  return enqueue<InboxDropPayload>("inbox-drop", { path });
}

export function queueFile(title: string, text: string, asks: string[] = []) {
  return enqueue<FilePayload>("file", { title, text, ...(asks.length && { asks }) });
}

export function queueBirthday(path: string, birthday: string) {
  return enqueue<BirthdayPayload>("birthday", { path, birthday });
}

export function queueIntakeSave(p: IntakeSavePayload) {
  return enqueue<IntakeSavePayload>("intake-save", p);
}

export function queueIntakeSkip(question: string, stage?: string) {
  return enqueue<IntakeSkipPayload>("intake-skip", { question, ...(stage && { stage }) });
}

export function queueIntakeTrack(track: IntakeTrackPayload["track"]) {
  return enqueue<IntakeTrackPayload>("intake-track", { track });
}

export function queueUndo(id: string) {
  return enqueue<UndoPayload>("undo", { id });
}
