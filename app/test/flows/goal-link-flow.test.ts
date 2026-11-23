import "fake-indexeddb/auto";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { linkTodos } from "@/flows/goal-link-flow.ts";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { list, remove } from "@/lib/sync/outbox.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { fixture, note, unlockTestVault } from "../helpers.ts";

const goal = note("goals/sample-goal.md", "# Why\n", { type: "Goal", title: "Sample goal" });

beforeAll(unlockTestVault);

beforeEach(async () => {
  for (const item of await list()) await remove(item.id);
  registerWrites();
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.reject(new TypeError("offline"))),
  );
  await clearStore();
  await putNotes(fixture());
});

afterEach(() => vi.unstubAllGlobals());

describe("linkTodos", () => {
  it("queues one toward edit for the picked to-do and leaves the note body to the home server", async () => {
    await linkTodos(goal, [
      {
        key: "areas/fitness.md::Buy a sample item",
        text: "Buy a sample item",
        path: "areas/fitness.md",
        noteTitle: "Fitness",
      },
    ]);
    expect([
      (await list()).map((item) => [item.kind, item.payload]),
      (await getNote("areas/fitness.md"))?.body,
    ]).toEqual([
      [["toward", { ref: "areas/fitness.md::Buy a sample item", toward: "goals/sample-goal.md" }]],
      fixture().find((n) => n.path === "areas/fitness.md")?.body,
    ]);
  });

  it("shows one toast naming the goal and how many to-dos were linked", async () => {
    clearToasts();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({}))),
    );
    await linkTodos(goal, [
      {
        key: "areas/fitness.md::Buy a sample item",
        text: "Buy a sample item",
        path: "areas/fitness.md",
        noteTitle: "Fitness",
      },
    ]);
    expect(toastSnapshot().map((t) => t.message)).toEqual(["Linked 1 to-do to Sample goal"]);
  });

  it("queues nothing when only new to-dos were typed", async () => {
    await linkTodos(goal, [{ key: "new::run 5 km", text: "Run 5 km" }]);
    expect(await list()).toEqual([]);
  });
});
