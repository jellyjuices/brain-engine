import { buildChanges } from "@shared/ask/changes.ts";
import { plainText } from "@/lib/notes/search.ts";
import { todayIso, type StoredNote } from "@/lib/notes/model.ts";
import type { AskLine } from "@/lib/notes/server-search.ts";
import { goalListsFrom, goalsOfNote, goalViewAt } from "./desktop-goals-api.ts";
import { changeNote, WRITES, type StoryData } from "./desktop-writes.ts";

interface Step {
  before: StoryData;
  after: StoryData;
}

type Read = (data: StoryData, params: URLSearchParams) => unknown;

const GOAL_WRITES = ["cross-off", "targets", "goal-fields", "goal-ties", "goal-order"];
const REAL_ROUTES = ["/api/update", "/api/update/check", "/api/update/app"];
const NOTE_ROUTE = "/api/notes/";
const GOAL_ROUTE = "/api/goals/";
const DATED_LINE = /^- (\d{4}-\d{2}-\d{2}) · (.+)$/;
const MIN_LETTERS = 4;
const MIN_WORDS = 2;

function wordsOf(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter((word) => word.length >= MIN_LETTERS)
    .map((word) => word.slice(0, MIN_LETTERS));
}

function askLines({ notes }: StoryData, question: string): AskLine[] {
  const asked = new Set(wordsOf(question));
  const all = notes.flatMap(({ path, title, type, body }) =>
    body.split("\n").map((raw, line) => {
      const [, date, words] = DATED_LINE.exec(raw) ?? [];
      const text = plainText(words ?? raw);
      const score = new Set(wordsOf(text).filter((word) => asked.has(word))).size;
      return { score, found: { path, line, text, title, type, ...(date && { date }) } };
    }),
  );
  return all
    .filter(({ score }) => score >= MIN_WORDS)
    .sort((a, b) => b.score - a.score)
    .map(({ found }) => found);
}

function changesOf({ notes }: StoryData, path: string) {
  const body = notes.find((note) => note.path === path)?.body ?? "";
  const lines = body.split("\n").flatMap((raw) => {
    const [, date, text] = DATED_LINE.exec(raw) ?? [];
    return date && text ? [{ date, text, path }] : [];
  });
  return buildChanges(lines);
}

const READS: Record<string, Read> = {
  "/api/notes": ({ notes }) => ({ now: new Date().toISOString(), notes }),
  "/api/jobs": () => ({ helper: "on" }),
  "/api/groups": () => ({ helper: "on", groups: [], older: 0 }),
  "/api/unsorted": () => ({ items: [] }),
  "/api/goal-ideas": () => ({ ideas: [] }),
  "/api/card": () => ({ hits: [] }),
  "/api/goals": ({ notes, edits }) => goalListsFrom(notes, edits),
  "/api/note-goals": ({ notes, edits }, params) => ({
    goals: goalsOfNote(notes, edits, params.get("path") ?? ""),
  }),
  "/api/changes": (data, params) => changesOf(data, params.get("path") ?? ""),
  "/api/ask": (data, params) => ({ lines: askLines(data, params.get("q") ?? ""), hits: [] }),
};

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

function undone(data: StoryData, { before, after }: Step): StoryData {
  const kept = data.notes.filter(
    (note) => before.notes.includes(note) || !after.notes.includes(note),
  );
  const paths = new Set(kept.map((note) => note.path));
  return {
    notes: [...kept, ...before.notes.filter((note) => !paths.has(note.path))],
    edits: data.edits.filter((edit) => before.edits.includes(edit) || !after.edits.includes(edit)),
  };
}

function pathIn(url: URL, route: string): string {
  return decodeURIComponent(url.pathname.slice(route.length));
}

export function desktopServer(start: StoredNote[], real: typeof fetch) {
  let data: StoryData = { notes: start, edits: [] };
  let answer = { answer: "", cites: [] as string[] };
  const steps = new Map<string, Step>();

  function save(after: StoryData, more: object = {}): Response {
    const id = crypto.randomUUID();
    steps.set(id, { before: data, after });
    data = after;
    return reply(200, { undo_id: id, ...more });
  }

  function readPath(url: URL): Response {
    if (url.pathname === "/api/ask/answer") return reply(200, { state: "done", ...answer });
    const goal =
      url.pathname.startsWith(GOAL_ROUTE) &&
      goalViewAt(data.notes, data.edits, pathIn(url, GOAL_ROUTE));
    if (goal) return reply(200, goal);
    const read = READS[url.pathname];
    return read ? reply(200, read(data, url.searchParams)) : reply(404, { error: "Not found" });
  }

  function startAnswer(question: string): Response {
    const best = askLines(data, question)[0];
    answer = { answer: best?.text ?? "", cites: best ? [`${best.path}:${best.line}`] : [] };
    return reply(200, { id: "story" });
  }

  function undo(id: string): Response {
    const step = steps.get(id);
    if (step) data = undone(data, step);
    return reply(200, { line: "Undone" });
  }

  function editGoal(kind: string, payload: Record<string, unknown>): Response {
    const edit = { id: crypto.randomUUID(), kind, payload, created_at: new Date().toISOString() };
    return save({ ...data, edits: [...data.edits, edit] });
  }

  function putNote(path: string, body: Partial<StoredNote>): Response {
    const given = Object.entries(body).filter(
      ([key, value]) => key !== "base" && value !== undefined,
    );
    const change = { ...Object.fromEntries(given), modified: todayIso() };
    save(changeNote(data, path, (note) => ({ ...note, ...change })));
    return reply(
      200,
      data.notes.find((note) => note.path === path),
    );
  }

  function write(url: URL, method: string, body: Record<string, unknown>): Response {
    const { pathname } = url;
    if (pathname === "/api/undo") return undo(String(body.id));
    if (pathname === "/api/ask/answer") return startAnswer(String(body.question));
    if (pathname.startsWith(NOTE_ROUTE)) {
      const path = pathIn(url, NOTE_ROUTE);
      if (method === "PUT") return putNote(path, body);
      return save({ ...data, notes: data.notes.filter((note) => note.path !== path) });
    }
    const goalWrite = pathname.replace("/api/", "");
    if (GOAL_WRITES.includes(goalWrite)) return editGoal(goalWrite, body);
    const change = WRITES[pathname];
    if (!change) return reply(404, { error: "Not found" });
    const written = change(data, body as never);
    return save(written.data, written.answer);
  }

  return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(input instanceof Request ? input.url : String(input), location.origin);
    if (url.origin !== location.origin) return reply(404, { error: "Not found" });
    const ours = /^\/(api|relay)\//.test(url.pathname) && !REAL_ROUTES.includes(url.pathname);
    if (!ours) return real(input, init);
    const method = init?.method ?? "GET";
    if (method === "GET") return readPath(url);
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : {};
    return write(url, method, body);
  };
}
