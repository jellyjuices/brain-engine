import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { openFiledLine } from "@/lib/flows/todos/note-line-move.ts";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { flush } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { note, unlockTestVault } from "../../../helpers.ts";

const sheet = vi.hoisted(() => vi.fn());
vi.mock("@/components/filed-line-sheet/filed-line-sheet.tsx", () => ({ filedLineSheet: sheet }));

const LINE = "- 2026-12-10 · The shed door sticks";
const filed = { line: LINE, date: "2026-12-10", text: "The shed door sticks" };
const garden = note("places/garden.md", `# Notes\n\n${LINE}\n`, { title: "Garden", type: "Place" });
const shed = note("places/shed.md", "# Notes\n", { title: "Shed", type: "Place" });

function answer(into: string) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ undo_id: "u1", into, line: LINE }))),
  );
}

function bodies(path: string) {
  const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls as [
    string,
    RequestInit,
  ][];
  return calls.filter(([p]) => p === path).map(([, init]) => JSON.parse(String(init.body)));
}

async function undo() {
  toastSnapshot()[0]
    ?.actions.find((a) => a.label === "Undo")
    ?.onClick();
  await vi.waitFor(async () => {
    await flush();
    expect(bodies("/api/undo")).toEqual([{ id: "u1" }]);
  });
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  await clearStore();
  clearToasts();
  resetSyncState();
  registerWrites();
  await putNotes([garden, shed]);
});

describe("moving a note line", () => {
  it("moves the line on this device, opens the subject from the toast, and Undo puts it back", async () => {
    answer(shed.path);
    sheet.mockResolvedValue({ kind: "move", pick: { note: shed } });
    await openFiledLine(garden, filed, vi.fn());
    expect(bodies("/api/move-line")).toEqual([{ path: garden.path, line: LINE, into: shed.path }]);
    expect((await getNote(garden.path))?.body).not.toContain("door sticks");
    expect((await getNote(shed.path))?.body).toContain(LINE);
    expect(toastSnapshot()[0]).toMatchObject({
      message: "Moved to Shed",
      href: "/note/places/shed.md",
    });
    await undo();
    await vi.waitFor(async () => expect((await getNote(garden.path))?.body).toContain(LINE));
    expect((await getNote(shed.path))?.body).not.toContain(LINE);
  });

  it("moves the line into a new subject and opens it from the toast", async () => {
    answer("things/shed-door.md");
    sheet.mockResolvedValue({ kind: "move", pick: { type: "Thing", name: "Shed door" } });
    await openFiledLine(garden, filed, vi.fn());
    expect(bodies("/api/move-line")).toEqual([
      { path: garden.path, line: LINE, new: { type: "Thing", name: "Shed door" } },
    ]);
    expect((await getNote(garden.path))?.body).not.toContain("door sticks");
    expect(toastSnapshot()[0]).toMatchObject({
      message: "Moved to Shed door",
      href: "/note/things/shed-door.md",
    });
  });

  it("a new subject with the name of one that exists moves into that one", async () => {
    answer(shed.path);
    sheet.mockResolvedValue({ kind: "move", pick: { type: "Place", name: "shed" } });
    await openFiledLine(garden, filed, vi.fn());
    expect(bodies("/api/move-line")).toEqual([{ path: garden.path, line: LINE, into: shed.path }]);
  });

  it("Edit opens the page editor and sends nothing", async () => {
    answer(shed.path);
    const onEdit = vi.fn();
    sheet.mockResolvedValue({ kind: "edit" });
    await openFiledLine(garden, filed, onEdit);
    expect(onEdit).toHaveBeenCalledOnce();
    expect(fetch).not.toHaveBeenCalled();
  });
});
