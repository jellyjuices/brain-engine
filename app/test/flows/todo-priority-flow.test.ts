import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { openTodo } from "@/flows/todo-flow.ts";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { resetChanges } from "@/lib/sync/changes.ts";
import { list } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import { note, unlockTestVault } from "../helpers.ts";

const todoSheet = vi.hoisted(() => vi.fn());
vi.mock("@/components/todo-sheet/todo-sheet.tsx", () => ({ todoSheet }));
const toast = vi.hoisted(() => vi.fn());
vi.mock("@/components/toast/toast-store.ts", () => ({ toast }));

const PLAN = "- [ ] Buy tomato stakes · due 2026-11-17";
const garden = note("places/garden.md", `# To-dos\n\n${PLAN}\n`, {
  title: "Garden",
  type: "Place",
});
const stakes = makeTodo({
  text: "Buy tomato stakes",
  path: garden.path,
  subject: "Garden",
  due: "2026-11-17",
});

beforeAll(unlockTestVault);

beforeEach(async () => {
  await clearStore();
  await putNotes([garden]);
  resetSyncState();
  resetChanges();
  registerWrites();
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
  todoSheet.mockReset();
  toast.mockClear();
});

describe("a priority pick through openTodo", () => {
  it("High marks the line, queues one write and shows a toast with Undo", async () => {
    todoSheet.mockResolvedValue({ kind: "priority", level: "high" });
    await openTodo(stakes);
    expect((await getNote(garden.path))!.body).toContain(`${PLAN} · priority high`);
    expect((await list()).map((i) => [i.kind, i.payload])).toEqual([
      ["edit-todo", { ref: `${garden.path}::Buy tomato stakes`, priority: "high" }],
    ]);
    expect(toast.mock.calls.map(([words, o]) => [words, o.action.label])).toEqual([
      ["Priority changed", "Undo"],
    ]);
  });

  it("the toast's Undo puts the old line back and drops the queued write", async () => {
    todoSheet.mockResolvedValue({ kind: "priority", level: "high" });
    await openTodo(stakes);
    toast.mock.calls[0]![1].action.onClick();
    await vi.waitFor(async () => expect(await list()).toEqual([]));
    expect((await getNote(garden.path))!.body).toContain(PLAN);
    expect((await getNote(garden.path))!.body).not.toContain("priority");
  });
});
