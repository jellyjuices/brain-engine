import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { openTodo } from "@/flows/todo-flow.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { list, remove } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import { note, unlockTestVault } from "../helpers.ts";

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
  for (const item of await list()) await remove(item.id);
  resetSyncState();
  registerWrites();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ undo_id: "u1" }))),
  );
  todoSheet.mockReset();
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
});
