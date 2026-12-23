import "fake-indexeddb/auto";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { closeOpenQuestion, openQuestionMenu } from "@/flows/open-question-flow.ts";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { note, unlockTestVault } from "../helpers.ts";

const openQuestionSheetMock = vi.hoisted(() => vi.fn());

vi.mock("@/components/open-question-sheet/open-question-sheet.tsx", () => ({
  openQuestionSheet: openQuestionSheetMock,
}));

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

describe("closing an open question", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-12T10:00:00"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("sends the close and the toast names the action", async () => {
    const path = "projects/garden-shed.md";
    const line = "- 2026-12-10 · open · Should the shed hold a workbench?";
    await putNotes([
      note(path, "# Notes\n\n- 2026-12-10 · open · Should the shed hold a workbench?\n"),
    ]);
    const result = await closeOpenQuestion(path, line);
    expect(result).toBe(true);
    expect(bodies("/api/close-question")).toEqual([{ path, line }]);
    expect(toastSnapshot()[0]?.message).toBe("Marked done");
    const stored = await getNote(path);
    expect(stored?.body).toBe(
      "# Notes\n\n- 2026-12-10 · done 2026-12-12 · Should the shed hold a workbench?\n",
    );
  });

  it("says so when the line is gone", async () => {
    await putNotes([note("topics/sleep.md", "# Notes\n\n- 2026-11-02 · Slept badly\n")]);
    const result = await closeOpenQuestion("topics/sleep.md", "- 2026-11-02 · Slept well");
    expect(result).toBe(false);
    expect(bodies("/api/close-question")).toEqual([]);
    expect(toastSnapshot()[0]?.tone).toBe("error");
  });
});

describe("open question menu", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-12T10:00:00"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("calls close when done is picked", async () => {
    const path = "projects/garden-shed.md";
    const line = "- 2026-12-10 · open · Should the shed hold a workbench?";
    const question = { line, date: "2026-12-10", text: "Should the shed hold a workbench?" };
    await putNotes([
      note(path, "# Notes\n\n- 2026-12-10 · open · Should the shed hold a workbench?\n"),
    ]);
    vi.mocked(openQuestionSheetMock).mockResolvedValue("done");
    await openQuestionMenu(note(path, `# Notes\n\n${line}\n`), question);
    expect(toastSnapshot()[0]?.message).toBe("Marked done");
    expect(bodies("/api/close-question")).toEqual([{ path, line }]);
    expect((await getNote(path))?.body).toBe(
      "# Notes\n\n- 2026-12-10 · done 2026-12-12 · Should the shed hold a workbench?\n",
    );
  });

  it("calls delete when delete is picked", async () => {
    const path = "projects/garden-shed.md";
    const line = "- 2026-12-10 · open · Should the shed hold a workbench?";
    const question = { line, date: "2026-12-10", text: "Should the shed hold a workbench?" };
    await putNotes([
      note(path, "# Notes\n\n- 2026-12-10 · open · Should the shed hold a workbench?\n"),
    ]);
    vi.mocked(openQuestionSheetMock).mockResolvedValue("delete");
    await openQuestionMenu(note(path, `# Notes\n\n${line}\n`), question);
    expect(bodies("/api/delete-line")).toEqual([{ path, line }]);
    expect(bodies("/api/close-question")).toEqual([]);
  });

  it("does nothing when null is returned", async () => {
    const path = "projects/garden-shed.md";
    const line = "- 2026-12-10 · open · Should the shed hold a workbench?";
    const question = { line, date: "2026-12-10", text: "Should the shed hold a workbench?" };
    await putNotes([
      note(path, "# Notes\n\n- 2026-12-10 · open · Should the shed hold a workbench?\n"),
    ]);
    vi.mocked(openQuestionSheetMock).mockResolvedValue(null);
    await openQuestionMenu(note(path, `# Notes\n\n${line}\n`), question);
    expect(fetch).not.toHaveBeenCalled();
    expect((await getNote(path))?.body).toBe(
      "# Notes\n\n- 2026-12-10 · open · Should the shed hold a workbench?\n",
    );
    expect(toastSnapshot()).toEqual([]);
  });
});
