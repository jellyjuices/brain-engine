import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { deleteFiledLine, moveLineTo, tagLineTo } from "@/lib/flows/todos/line-flow.ts";
import { closeOpenQuestion, openQuestionMenu } from "@/lib/flows/intake/open-question-flow.ts";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { flush } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import { note, unlockTestVault } from "../../../helpers.ts";

const sheet = vi.hoisted(() => vi.fn());
vi.mock("@/components/open-question-sheet/open-question-sheet.tsx", () => ({
  openQuestionSheet: sheet,
}));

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

  it("sends the move, links the subject in the toast, and Undo asks the home server", async () => {
    await moveLineTo(todo, shed);
    expect(bodies("/api/move-line")).toEqual([{ path: garden.path, line, into: shed.path }]);
    const toast = toastSnapshot()[0];
    expect(toast?.message).toBe("Moved to Shed");
    expect(toast?.href).toBe("/note/places/shed.md");
    toast?.actions.find((a) => a.label === "Undo")?.onClick();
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
  const { garden, todo } = filed("Buy tomato stakes #garden #spring");

  beforeEach(() => putNotes([garden, shed]));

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

describe("an open question", () => {
  it("says so when the line is gone", async () => {
    await putNotes([note("topics/sleep.md", "# Notes\n\n- 2026-11-02 · Slept badly\n")]);
    expect(await closeOpenQuestion("topics/sleep.md", "- 2026-11-02 · Slept well")).toBe(false);
    expect(bodies("/api/close-question")).toEqual([]);
    expect(toastSnapshot()[0]?.tone).toBe("error");
  });

  it("a menu closed with no pick changes nothing", async () => {
    const line = "- 2026-12-10 · open · Should the shed hold a workbench?";
    const asked = note(shed.path, `# Notes\n\n${line}\n`, { title: "Shed", type: "Place" });
    await putNotes([asked]);
    sheet.mockResolvedValue(null);
    await openQuestionMenu(asked, {
      line,
      date: "2026-12-10",
      text: "Should the shed hold a workbench?",
    });
    expect(fetch).not.toHaveBeenCalled();
    expect((await getNote(shed.path))?.body).toBe(asked.body);
    expect(toastSnapshot()).toEqual([]);
  });
});
