import {
  appendToSection,
  captureText,
  LOOPS_HEADING,
  newTodoLine,
  NOTES_HEADING,
  parseTodoLine,
} from "@shared/line/index.ts";
import { bodyWithoutTag, bodyWithTag, lineWithoutTag, lineWithTag } from "@shared/tags/index.ts";
import { datedTodo, parseWhen, splitPrefix } from "@shared/todos/index.ts";
import { ARCHIVE, slugOf, todayIso, type StoredNote } from "@/lib/notes/model.ts";
import { applyDecision, type Decision } from "@/lib/sync/local-edit.ts";
import type { OutboxItem } from "@/lib/sync/outbox.ts";
import { applyTodoEdit } from "@/lib/sync/todo-edit.ts";
import type { InboxPayload, SortPayload, TodoEditPayload } from "@/lib/sync/write-payloads.ts";
import { sampleNote } from "./desktop-notes.ts";

export interface StoryData {
  notes: StoredNote[];
  edits: OutboxItem[];
}

interface Written {
  data: StoryData;
  answer?: Record<string, unknown>;
}

type Fields = Record<string, string>;
type Write = (data: StoryData, body: never) => Written;
type NoteChange = (note: StoredNote) => StoredNote;

const FOLDERS: Record<string, string> = {
  Area: "areas",
  Event: "events",
  Goal: "goals",
  Group: "groups",
  Person: "people",
  Place: "places",
  Project: "projects",
  Thing: "things",
  Topic: "topics",
};

export function changeNote(data: StoryData, path: string, change: NoteChange): StoryData {
  return { ...data, notes: data.notes.map((note) => (note.path === path ? change(note) : note)) };
}

function newNote(data: StoryData, folder: string, type: string, title: string, meta = {}): Written {
  const slug = title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-");
  const path = `${folder}/${slug}.md`;
  const created = !data.notes.some((note) => note.path === path);
  if (!created) return { data, answer: { path, created } };
  const note = sampleNote(path, type, title, { modified: todayIso(), meta });
  return { data: { ...data, notes: [...data.notes, note] }, answer: { path, created } };
}

function addLine(data: StoryData, path: string, heading: string, line: string): StoryData {
  return changeNote(data, path, (note) => ({
    ...note,
    body: appendToSection(note.body, heading, line),
  }));
}

function decide(toDecision: (fields: Fields) => Decision): Write {
  return (data, fields: Fields) => {
    const [path = "", text = ""] = (fields.ref ?? "").split("::");
    const note = data.notes.find((one) => one.path === path);
    if (!note) return { data };
    const isLine = note.body.split("\n").some((line) => parseTodoLine(line));
    const kind = note.type === "Event" && !isLine ? "event" : "todo";
    const todo = { text, path, subject: note.title, kind, ref: fields.ref ?? "" } as const;
    const after = applyDecision(note, todo, toDecision(fields), todayIso());
    return { data: after ? changeNote(data, path, () => after) : data };
  };
}

function editTodo(data: StoryData, payload: TodoEditPayload): Written {
  const [path = "", words = ""] = payload.ref.split("::");
  const { text, priority, when } = payload;
  function at(one?: string) {
    return data.notes.find((note) => note.path === one);
  }
  const home = at(path);
  const toward = at(payload.toward);
  const into = at(payload.into);
  const edit = {
    ...(text !== undefined && { text }),
    ...(priority && { priority }),
    ...(when && { when }),
    ...(toward && { toward }),
    ...(into && { into }),
  };
  const after = home && applyTodoEdit(home, words, edit, todayIso());
  const changed = after?.notes ?? [];
  return { data: changed.reduce((now, note) => changeNote(now, note.path, () => note), data) };
}

function addWords(data: StoryData, payload: InboxPayload & { client_id?: string }): Written {
  const { text, into, client_id: id = crypto.randomUUID() } = payload;
  if (!into) {
    const path = `inbox/${id}.md`;
    const note = sampleNote(path, "Capture", text, {
      body: text,
      modified: todayIso(),
      meta: { client_id: id, created: new Date().toISOString() },
    });
    return { data: { ...data, notes: [...data.notes, note] }, answer: { saved: "inbox", path } };
  }
  const { when = { kind: "date" as const }, text: words } = splitPrefix(text, todayIso());
  const todo = datedTodo(words, when, todayIso());
  const answer = { saved: "filed", path: into };
  if (!todo)
    return { data: addLine(data, into, NOTES_HEADING, `- ${todayIso()} · ${words}`), answer };
  return { data: addLine(data, into, LOOPS_HEADING, newTodoLine(todo)), answer };
}

function archive(data: StoryData, path: string): StoryData {
  return changeNote(data, path, (note) => ({ ...note, path: `${ARCHIVE}/${slugOf(path)}.md` }));
}

function sortWords(data: StoryData, payload: SortPayload): Written {
  const { path, when, into, new: fresh } = payload;
  const words = captureText(data.notes.find((note) => note.path === path)?.body ?? "");
  const made = fresh && newNote(data, FOLDERS[fresh.type] ?? "topics", fresh.type, fresh.name);
  const home = into ?? String(made?.answer?.path);
  const { due, outcome } = parseWhen(when, todayIso());
  const line = newTodoLine({ text: words, due, outcome });
  return {
    data: archive(addLine(made?.data ?? data, home, LOOPS_HEADING, line), path),
    answer: { into: home },
  };
}

interface TagsBody {
  path: string;
  line?: string;
  add: string[];
  remove: string[];
}

function tagIt(data: StoryData, { path, line, add, remove }: TagsBody): Written {
  function retag(words: string) {
    return add.reduce(lineWithTag, remove.reduce(lineWithoutTag, words));
  }
  function retagText(body: string) {
    return add.reduce(bodyWithTag, remove.reduce(bodyWithoutTag, body)).trim();
  }
  return {
    data: changeNote(data, path, (note) => ({
      ...note,
      body: line === undefined ? retagText(note.body) : note.body.replace(line, retag(line)),
    })),
  };
}

function withoutLine(data: StoryData, { path, line }: Fields): StoryData {
  return changeNote(data, path ?? "", (note) => ({
    ...note,
    body: note.body
      .split("\n")
      .filter((one) => one !== line)
      .join("\n"),
  }));
}

export const WRITES: Record<string, Write> = {
  "/api/done": decide((fields) => ({ kind: "done", ...fields })),
  "/api/move": decide(({ when = "" }) => ({ kind: "move", when })),
  "/api/drop": decide((fields) => ({ kind: "drop", ...fields })),
  "/api/reopen": decide(() => ({ kind: "reopen" })),
  "/api/skip": decide(() => ({ kind: "skip" })),
  "/api/stop-repeat": decide(() => ({ kind: "stopRepeat" })),
  "/api/edit-todo": editTodo,
  "/api/inbox": addWords,
  "/api/add": addWords,
  "/api/sort": sortWords,
  "/api/inbox-drop": (data, { path }: { path: string }) => ({ data: archive(data, path) }),
  "/api/tags": tagIt,
  "/api/delete-line": (data, fields: Fields) => ({ data: withoutLine(data, fields) }),
  "/api/move-line": (data, fields: Fields) => ({
    data: addLine(withoutLine(data, fields), fields.into ?? "", LOOPS_HEADING, fields.line ?? ""),
  }),
  "/api/note-entry": (data, { path = "", date, text }: Fields) => ({
    data: addLine(data, path, NOTES_HEADING, `- ${date} · ${text}`),
  }),
  "/api/people": (data, { name = "", birthday }: Fields) =>
    newNote(data, "people", "Person", name, birthday ? { birthday } : {}),
  "/api/subjects": (data, { type = "", name = "" }: Fields) =>
    newNote(data, FOLDERS[type] ?? "topics", type, name),
  "/api/birthday": (data, { path = "", birthday }: Fields) => ({
    data: changeNote(data, path, (note) => ({ ...note, meta: { ...note.meta, birthday } })),
  }),
  "/api/notes": (data, { title = "" }: Fields) =>
    newNote(data, "goals", "Goal", title, { status: "active", areas: [] }),
};
