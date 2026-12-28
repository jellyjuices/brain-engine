import "fake-indexeddb/auto";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { openTodo } from "@/lib/flows/todos/todo-flow.ts";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { list } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import { note, unlockTestVault } from "../../../helpers.ts";

const todoSheet = vi.hoisted(() => vi.fn());
vi.mock("@/components/todo-sheet/todo-sheet.tsx", () => ({ todoSheet }));

const line = "- [ ] Buy tomato stakes #garden #spring";
const garden = note("places/garden.md", `# To-dos\n\n${line}\n`, {
  title: "Garden",
  type: "Place",
});
const todo = makeTodo({
  text: "Buy tomato stakes #garden #spring",
  path: garden.path,
  subject: "Garden",
});

beforeAll(unlockTestVault);

beforeEach(async () => {
  await clearStore();
  await putNotes([garden]);
  resetSyncState();
  registerWrites();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ undo_id: "u1" }))),
  );
  todoSheet.mockReset();
});

afterEach(() => {
  clearToasts();
  vi.useRealTimers();
});

function bodies(path: string) {
  const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls as [
    string,
    RequestInit,
  ][];
  return calls.filter(([p]) => p === path).map(([, init]) => JSON.parse(String(init.body)));
}

describe("openTodo", () => {
  it("with a tags answer saves the tags on the line", async () => {
    todoSheet.mockResolvedValue({ kind: "tags", picked: ["garden", "Errand"] });
    await openTodo(todo);
    expect(bodies("/api/tags")).toEqual([
      { path: garden.path, line, add: ["Errand"], remove: ["spring"] },
    ]);
  });

  it("closed with no answer sends nothing", async () => {
    todoSheet.mockResolvedValue(null);
    await openTodo(todo);
    expect(bodies("/api/tags")).toEqual([]);
  });

  it.each([
    ["someday", "Moved to Someday"],
    ["waiting", "On hold"],
    ["2026-11-05", "Moved to Today"],
    ["2026-11-09", "Moved to Mon"],
    ["2027-01-20", "Moved to Jan 20"],
  ])("a move to %s shows %s", async (when, words) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 5, 12));
    todoSheet.mockResolvedValue({ kind: "move", when });

    await openTodo(todo);

    expect(toastSnapshot().map((t) => t.message)).toEqual([words]);
  });

  it("a priority pick marks the line, queues one write and offers Undo", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    todoSheet.mockResolvedValue({ kind: "priority", level: "high" });

    await openTodo(todo);

    expect((await getNote(garden.path))?.body).toContain("#spring · priority high");
    expect((await list()).map((item) => item.kind)).toEqual(["edit-todo"]);
    expect(toastSnapshot().map((t) => [t.message, t.actions.map((a) => a.label)])).toEqual([
      ["Priority edited", ["Undo"]],
    ]);
  });
});
