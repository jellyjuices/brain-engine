import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { deleteFiledLine, moveLineTo, tagLineTo } from "@/flows/line-flow.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { flush } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import { note, unlockTestVault } from "../helpers.ts";

const shed = note("places/shed.md", "", { title: "Shed", type: "Place" });

function filed(text: string) {
  const line = `- [ ] ${text}`;
  const garden = note("places/garden.md", `# To-dos\n\n${line}\n`, {
    title: "Garden",
    type: "Place",
  });
  return { line, garden, todo: makeTodo({ text, path: garden.path, subject: "Garden" }) };
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  await clearStore();
  clearToasts();
  resetSyncState();
  registerWrites();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ undo_id: "u1" }))),
  );
});

function bodies(path: string) {
  const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls as [
    string,
    RequestInit,
  ][];
  return calls.filter(([p]) => p === path).map(([, init]) => JSON.parse(String(init.body)));
}

describe("moving a filed line", () => {
  const { line, garden, todo } = filed("Buy tomato stakes");

  beforeEach(() => putNotes([garden, shed]));

  it("sends the move and the toast names the subject with a link", async () => {
    await moveLineTo(todo, shed);
    expect(bodies("/api/move-line")).toEqual([{ path: garden.path, line, into: shed.path }]);
    const toast = toastSnapshot()[0];
    expect(toast?.message).toBe("Moved to Shed");
    expect(toast?.href).toBe("/note/places/shed.md");
  });

  it("Undo asks the home server to undo it", async () => {
    await moveLineTo(todo, shed);
    toastSnapshot()[0]
      ?.actions.find((a) => a.label === "Undo")
      ?.onClick();
    await vi.waitFor(async () => {
      await flush();
      expect(bodies("/api/undo")).toEqual([{ id: "u1" }]);
    });
  });

  it("says so when the line is gone", async () => {
    await moveLineTo({ ...todo, text: "Gone" }, shed);
    expect(bodies("/api/move-line")).toEqual([]);
    expect(toastSnapshot()[0]?.tone).toBe("error");
  });
});

describe("tagging a filed line", () => {
  const { line, garden, todo } = filed("Buy tomato stakes #garden #spring");

  beforeEach(() => putNotes([garden, shed]));

  it("sends the add and remove and shows the toast with Undo", async () => {
    await tagLineTo(todo, ["garden", "Errand"]);
    expect(bodies("/api/tags")).toEqual([
      { path: garden.path, line, add: ["Errand"], remove: ["spring"] },
    ]);
    const toast = toastSnapshot()[0];
    expect(toast?.message).toBe("Tags saved");
    expect(toast?.actions?.some((a) => a.label === "Undo")).toBe(true);
  });

  it("sends nothing when tags are the same", async () => {
    await tagLineTo(todo, ["garden", "spring"]);
    expect(bodies("/api/tags")).toEqual([]);
  });

  it("toasts an error when the line is gone", async () => {
    await tagLineTo({ ...todo, text: "Gone" }, ["garden"]);
    expect(bodies("/api/tags")).toEqual([]);
    expect(toastSnapshot()[0]?.tone).toBe("error");
  });
});

describe("deleting a filed line", () => {
  it("says so and sends nothing when the line is gone", async () => {
    await putNotes([note("topics/sleep.md", "# Notes\n\n- 2026-11-02 · Slept badly\n")]);
    await deleteFiledLine("topics/sleep.md", "- 2026-11-02 · Slept well");
    expect(bodies("/api/delete-line")).toEqual([]);
    expect(toastSnapshot()[0]?.tone).toBe("error");
  });
});
